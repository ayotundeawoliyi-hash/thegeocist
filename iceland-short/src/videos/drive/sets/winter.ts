// Look test for the winter-mechanic short (fictional story, real science: cold air drops tire pressure).
// Realistic take on the kit: photo sky (Poly Haven "snowy_field", also the reflections), photo snow + snowy asphalt,
// no ink outlines, snow on every car, Ron's garage with real Poly Haven props, a POV dashboard with the tire warning,
// a tire gauge close-up and the mechanic's new boat.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { staticFile } from "remotion";
import { SetModule, V3, Cam } from "../core";
import { B, Bs, cyl, std, flat, panel, rbox, ctex, fit, LAT, metal, brickTex, plasterTex, lit } from "../kit";
import { makeCar, addDashboard, setDashText, CarType } from "../cars";
import { makeRealCar, preloadRealCars, preloadDriver, RealCar } from "../realcars";
preloadRealCars();
const DRV: [string, string][] = [["earl", "m_worried"], ["hank", "m_shock"], ["walt", ""], ["benny", "m_worried"], ["lou", "m_angry"], ["frank", ""], ["dale", "m_smirk"]];
for (const [w, f] of DRV) preloadDriver(w, f);

// sky photo: the sun sits at u = 0.6 of the panorama, ~22 deg up -> world azimuth atan2(x, z)
const SUN_AZ = Math.atan2(Math.cos(0.2 * Math.PI), Math.sin(0.2 * Math.PI)), SUN_EL = 22;
const sunFor = (pos: V3, look: V3) => SUN_AZ - Math.atan2(look[0] - pos[0], look[2] - pos[2]);

const texCache = new Map<string, THREE.Texture>(), gltfCache = new Map<string, THREE.Group>();
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
const TEX_FILES = ["snow_02.jpg", "snow_02_n.jpg", "asphalt_snow.jpg", "asphalt_snow_n.jpg", "sky.jpg"], PROPS = ["tire_pump", "metal_toolbox", "old_tyre"];
const baseTex = new Map<string, THREE.Texture>();
for (const f of TEX_FILES) PRE.push(new THREE.TextureLoader().loadAsync(staticFile("winter/" + f)).then((t) => { baseTex.set(f, t); }));
const draco = new DRACOLoader(); draco.setDecoderPath(staticFile("winter/draco/"));
for (const d of ["ferrari", "concept"]) { const L = new GLTFLoader(); L.setDRACOLoader(draco); PRE.push(L.loadAsync(staticFile(`winter/cars/${d}.glb`)).then((g) => { gltfCache.set("car_" + d, g.scene); })); }
for (const d of PROPS) PRE.push(new GLTFLoader().loadAsync(staticFile(`winter/${d}/model.gltf`)).then((g) => { gltfCache.set(d, g.scene); }));
function photo(name: string, rx = 1, ry = 1, color = true) {
  const key = name + rx + ry; let t = texCache.get(key); if (t) return t;
  const b = baseTex.get(name); t = b ? b.clone() : new THREE.Texture(); t.needsUpdate = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texCache.set(key, t); return t;
}
function prop(R: THREE.Object3D, dir: string, x: number, y: number, z: number, ry = 0, s = 1) {
  const src = gltfCache.get(dir); if (!src) return; const g = src.clone(true);
  g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s);
  g.traverse((o) => { o.castShadow = o.receiveShadow = true; o.userData.noInk = true; }); R.add(g);
}

// snow caps: [roof top y, roof x0, x1, cap width, hood x, hood y, hood tilt, hood width]
const SNOW: Partial<Record<CarType, number[]>> = {
  sedan: [1.435, -0.62, 0.38, 1.18, 1.55, 0.925, -0.13, 1.45], suv: [1.84, -1.65, 0.3, 1.42, 1.62, 1.165, -0.06, 1.6],
  pickup: [1.94, -0.5, 0.58, 1.42, 2.0, 1.225, -0.04, 1.6], hatch: [1.52, -1.6, 0.18, 1.18, 1.38, 0.905, -0.16, 1.38],
};
function snowCar(car: THREE.Group, type: CarType, m: THREE.Material, seed: number) {
  const s = SNOW[type]; if (!s) return; const [ry, x0, x1, w, hx, hy, ht, hw] = s;
  const cap = new THREE.Mesh(rbox(x1 - x0, 0.1, w, 0.045), m); cap.position.set((x0 + x1) / 2, ry + 0.03, 0); car.add(cap);
  const cap2 = new THREE.Mesh(rbox((x1 - x0) * 0.6, 0.06, w * 0.7, 0.03), m); cap2.position.set((x0 + x1) / 2 + ((seed % 3) - 1) * 0.12, ry + 0.09, ((seed % 2) - 0.5) * 0.1); car.add(cap2);
  const hood = new THREE.Mesh(rbox(1.0, 0.05, hw, 0.025), m); hood.position.set(hx, hy + 0.02, 0); hood.rotation.z = ht; car.add(hood);
  for (const o of [cap, cap2, hood]) { o.castShadow = true; o.receiveShadow = true; o.userData.noInk = true; }
}

// a speedboat hull lofted from V sections (x = length, transom at -L/2, bow at +L/2)
function hullGeo(L = 5.4, W = 1.05) {
  const N = 16, pos: number[] = [], idx: number[] = [];
  for (let s = 0; s <= N; s++) {
    const k = s / N, x = -L / 2 + L * k, b = Math.max(0, (k - 0.55) / 0.45);
    const w = Math.max(0.02, W * Math.sqrt(Math.max(0, 1 - b * b))), deck = 0.95 + 0.12 * k * k, keel = 0.32 * b * b, chine = keel + 0.32 - 0.12 * b;
    for (const [z, y] of [[-w, deck], [-w * 0.9, chine], [0, keel], [w * 0.9, chine], [w, deck]]) pos.push(x, y, z);
  }
  for (let s = 0; s < N; s++) for (let j = 0; j < 4; j++) { const a = s * 5 + j, b2 = a + 5; idx.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
  for (const j of [[0, 1, 2], [0, 2, 4], [2, 3, 4]]) idx.push(j[0], j[2], j[1]);   // transom
  for (let s = 0; s < N; s++) { const a = s * 5, b2 = a + 5; idx.push(a, a + 4, b2, b2, a + 4, b2 + 4); }   // deck
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;
}
const nameTex = (t: string) => ctex("w_name" + t, 1024, 256, (g) => { g.clearRect(0, 0, 1024, 256); g.fillStyle = "#13294b"; g.font = `italic 900 170px ${LAT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 512, 135); });
const signTex = () => ctex("w_ron", 1536, 384, (g) => {
  g.fillStyle = "#b3141c"; g.fillRect(0, 0, 1536, 384); g.strokeStyle = "#fff"; g.lineWidth = 16; g.strokeRect(18, 18, 1500, 348);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "RON'S GARAGE", 768, 150, 190, 1380, LAT, "900"); fit(g, "TIRES  ·  AIR  ·  REPAIRS", 768, 290, 84, 1300, LAT, "800");
});
const boardTex = () => ctex("w_board", 512, 640, (g) => {
  g.fillStyle = "#1d1f22"; g.fillRect(0, 0, 512, 640); g.strokeStyle = "#c9b48a"; g.lineWidth = 22; g.strokeRect(0, 0, 512, 640);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "TIRE LIGHT ON?", 256, 110, 62, 440, LAT, "900");
  g.fillStyle = "#ffd21a"; fit(g, "AIR FILL", 256, 260, 96, 440, LAT, "900"); fit(g, "$20", 256, 400, 170, 440, LAT, "900"); g.fillStyle = "#fff"; fit(g, "PER TIRE", 256, 540, 70, 440, LAT, "800");
});
const gaugeTex = () => ctex("w_gauge", 512, 512, (g) => {
  g.fillStyle = "#f4f1ea"; g.beginPath(); g.arc(256, 256, 250, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#222"; g.lineWidth = 6; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 40px ${LAT}`; g.fillStyle = "#222";
  for (let v = 0; v <= 60; v += 5) { const a = Math.PI * (0.75 + 1.5 * (v / 60)), r0 = v % 10 ? 200 : 185; g.beginPath(); g.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); g.lineTo(256 + Math.cos(a) * 230, 256 + Math.sin(a) * 230); g.stroke();
    if (v % 10 === 0) g.fillText(String(v), 256 + Math.cos(a) * 150, 256 + Math.sin(a) * 150); }
  g.fillStyle = "#c0392b"; g.globalAlpha = 0.25; g.beginPath(); g.moveTo(256, 256); g.arc(256, 256, 232, Math.PI * (0.75), Math.PI * (0.75 + 1.5 * 28 / 60)); g.fill(); g.globalAlpha = 1;
  g.fillStyle = "#222"; g.font = `900 46px ${LAT}`; g.fillText("PSI", 256, 360);
  const a = Math.PI * (0.75 + 1.5 * (26 / 60)); g.strokeStyle = "#d01818"; g.lineWidth = 12; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a) * 205, 256 + Math.sin(a) * 205); g.stroke();
  g.fillStyle = "#111"; g.beginPath(); g.arc(256, 256, 22, 0, Math.PI * 2); g.fill();
});
const shopTex = (name: string, base: string, awn: string) => ctex("w_shop" + name, 1024, 768, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 3; i++) { g.fillStyle = "#26303a"; g.fillRect(90 + i * 300, 90, 210, 170); g.fillStyle = "rgba(255,226,170,0.55)"; g.fillRect(100 + i * 300, 100, 190, 150); g.fillStyle = "#f4f1ea"; g.fillRect(84 + i * 300, 262, 222, 14); }
  g.fillStyle = awn; g.fillRect(40, 420, 944, 80); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, name, 512, 462, 56, 860, LAT, "900");
  g.fillStyle = "#1f2a33"; g.fillRect(70, 510, 884, 258); g.fillStyle = "rgba(255,230,180,0.6)"; g.fillRect(90, 530, 560, 220); g.fillStyle = "#3a2a1e"; g.fillRect(700, 530, 220, 238);
});

let povCar: THREE.Group | null = null;
// plowed snowbank: a long mound with lumpy noise (x across, z along)
function bank(x: number, z0: number, z1: number, m: THREE.Material, seed: number) {
  const L = Math.abs(z1 - z0), g = new THREE.PlaneGeometry(1.9, L, 12, Math.ceil(L * 1.5)); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.95, w = p.getZ(i), n = Math.sin(w * 1.3 + seed) * 0.5 + Math.sin(w * 3.7 + u * 2 + seed * 3) * 0.3 + Math.sin(w * 9.1 - u * 5) * 0.12;
    const prof = Math.max(0, 1 - u * u) ** 0.7; p.setY(i, prof * (0.55 + 0.18 * n) - 0.04); p.setX(i, p.getX(i) + n * 0.08); }
  g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.position.set(x, 0, (z0 + z1) / 2); o.receiveShadow = o.castShadow = true; o.userData.noInk = true; return o;
}
let skyDome: THREE.Mesh | null = null;

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const snowM = new THREE.MeshStandardMaterial({ map: photo("snow_02.jpg", 60, 60), normalMap: photo("snow_02_n.jpg", 60, 60, false), roughness: 0.82, color: "#ffffff" });
  flat(R, 600, 600, snowM, 0, 0, -100);
  const road = new THREE.MeshStandardMaterial({ map: photo("asphalt_snow.jpg", 2, 70), normalMap: photo("asphalt_snow_n.jpg", 2, 70, false), roughness: 0.62, color: "#dcd7d0", envMapIntensity: 0.45 });
  flat(R, 10, 420, road, 0, 0.02, -110);
  // centre line (worn yellow, dashed) + snowy edges
  const yl = new THREE.MeshStandardMaterial({ color: "#d9b13a", roughness: 0.6, transparent: true, opacity: 0.85 });
  for (let z = 50; z > -320; z -= 9) flat(R, 0.13, 4.5, yl, 0, 0.03, z);
  const capM = new THREE.MeshStandardMaterial({ color: "#f4f8ff", roughness: 0.78 });
  const bankM = new THREE.MeshStandardMaterial({ map: photo("snow_02.jpg", 6, 1), color: "#eef4fb", roughness: 0.85 });
  for (const s of [-1, 1]) {
    // plowed snowbank along the kerb (gap at the garage driveway), sidewalk, kerb
    for (const [z0, z1] of (s > 0 ? [[58, -29], [-51, -320]] : [[58, -320]])) R.add(bank(s * 5.6, z0, z1, bankM, s));
    B(R, 0.25, 0.16, 420, "#b9bcc0", s * 5.05, 0.08, -110, 0.02);
    flat(R, 3, 420, new THREE.MeshStandardMaterial({ map: photo("snow_02.jpg", 2, 140), color: "#e6ebf2", roughness: 0.8 }), s * 7.4, 0.12, -110);
  }
  // street lights
  for (let z = 40; z > -300; z -= 32) for (const s of [-1, 1]) { cyl(R, 0.08, 0.11, 7, metal("#3b3f45", 0.5), s * 6.3, 3.5, z + (s > 0 ? 16 : 0)); B(R, 1.4, 0.08, 0.08, metal("#3b3f45", 0.5), s * 5.7, 7, z + (s > 0 ? 16 : 0)); B(R, 0.6, 0.14, 0.3, "#d5d8dc", s * 5.1, 6.93, z + (s > 0 ? 16 : 0)); }
  // shops both sides (photo-less but lit windows), snow on every roof
  const shops: [string, string, string][] = [["DINER", "#c9b79c", "#2a6db0"], ["HARDWARE", "#a86a4f", "#2f7d3a"], ["BAKERY", "#e3d3b8", "#b3141c"], ["BARBER", "#8e9aa6", "#1d1f22"], ["POST OFFICE", "#d8cfc0", "#13294b"], ["BOOKS", "#9c7f63", "#7a2f6a"]];
  const shopAt = (x: number, z: number, i: number, face: number) => {
    const [n, base, awn] = shops[i % shops.length], w = 11, h = 7.2 + (i % 3) * 1.4, d = 10;
    const wall = new THREE.MeshStandardMaterial({ map: (i % 2 ? brickTex("#9a5038") : plasterTex("#e6dccb")).clone(), roughness: 0.9 }); (wall.map as THREE.Texture).repeat.set(3, 2);
    Bs(R, d, h, w, wall, x + face * d / 2, 0, z, 0.05);
    panel(R, w * 0.94, w * 0.94 * 0.75, new THREE.MeshStandardMaterial({ map: shopTex(n, base, awn), roughness: 0.7 }), x - face * 0.01, h * 0.46, z, face > 0 ? -Math.PI / 2 : Math.PI / 2);
    const cap = new THREE.Mesh(rbox(d + 0.4, 0.35, w + 0.4, 0.15), capM); cap.position.set(x + face * d / 2, h + 0.12, z); cap.castShadow = true; cap.userData.noInk = true; R.add(cap);
    B(R, 0.5, 0.4, w + 0.3, "#5a4636", x - face * 0.2, h - 0.2, z, 0.05);
  };
  let n = 0; for (let z = 34; z > -260; z -= 12.5) { shopAt(-9, z, n++, -1); if (z > -26 || z < -76) shopAt(9, z, n + 3, 1); }
  // ---- Ron's garage (right side, z -31 .. -49), two bays facing the street
  const gx = 9.2, gz = -40, GW = 19, GH = 6.4, GD = 14;
  const gwall = new THREE.MeshStandardMaterial({ map: plasterTex("#dcd6ca").clone(), roughness: 0.92 }); (gwall.map as THREE.Texture).repeat.set(4, 2);
  const G = new THREE.Group(); R.add(G);
  for (const [zz, ww] of [[gz + 8.6, 1.8], [gz, 1.6], [gz - 8.6, 1.8]] as [number, number][]) Bs(G, 0.6, GH, ww, gwall, gx + 0.3, 0, zz, 0.03);
  Bs(G, 0.6, GH - 4.6, GW, gwall, gx + 0.3, 4.6, gz, 0.03);
  Bs(G, GD, GH, 0.4, gwall, gx + GD / 2, 0, gz + GW / 2, 0.03); Bs(G, GD, GH, 0.4, gwall, gx + GD / 2, 0, gz - GW / 2, 0.03); Bs(G, 0.4, GH, GW, gwall, gx + GD, 0, gz, 0.03);
  Bs(G, GD, 0.3, GW, "#6f747a", gx + GD / 2, GH, gz, 0.03);
  const roofSnow = new THREE.Mesh(rbox(GD + 0.5, 0.4, GW + 0.5, 0.18), capM); roofSnow.position.set(gx + GD / 2, GH + 0.45, gz); roofSnow.castShadow = true; roofSnow.userData.noInk = true; G.add(roofSnow);
  flat(G, GD - 0.4, GW - 0.6, new THREE.MeshStandardMaterial({ color: "#8a8f95", roughness: 0.6 }), gx + GD / 2, 0.03, gz);
  // roll-up doors (half up, ribbed) + warm work lights inside
  for (const bz of [gz + 4.3, gz - 4.3]) {
    for (let k = 0; k < 6; k++) B(G, 0.08, 0.3, 6.4, metal("#d7dbe0", 0.45), gx + 0.1, 4.55 - k * 0.3, bz, 0.02);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.4), lit("#fff4dc", 2.4)); lamp.position.set(gx + 5, GH - 0.25, bz); G.add(lamp);
    const pl = new THREE.PointLight("#ffe7c2", 30, 14, 2); pl.position.set(gx + 5, GH - 0.8, bz); G.add(pl);
  }
  panel(G, 9.5, 2.4, new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.55 }), gx - 0.02, 5.4, gz, -Math.PI / 2);
  // concrete apron from the road to the bays
  flat(R, 4.6, 18, new THREE.MeshStandardMaterial({ color: "#9ea3a8", roughness: 0.75 }), 7.0, 0.13, gz);
  // sandwich board on the sidewalk: "$20 PER TIRE"
  const bd = new THREE.Group(); bd.position.set(6.4, 0.12, gz + 11); bd.rotation.y = -0.5; R.add(bd);
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.7, side: THREE.DoubleSide })); p.position.set(s * 0.17, 0.48, 0); p.rotation.set(0, -Math.PI / 2, s * 0.2); bd.add(p); }
  // air pump + props from Poly Haven
  Bs(R, 0.55, 1.4, 0.45, "#c0161e", 8.1, 0.12, gz - 10.2, 0.05); cyl(R, 0.03, 0.03, 1.3, "#111", 8.1, 0.8, gz - 9.9);
  prop(R, "tire_pump", gx + 1.5, 0.03, gz + 1.0, 0.6, 1.0);
  prop(R, "metal_toolbox", gx + 12.6, 0.03, gz + 6.5, -1.2, 1.0);
  for (let i = 0; i < 5; i++) prop(R, "old_tyre", gx + 2.2, 0.03 + i * 0.22, gz - 0.9, i * 0.7, 1.0);
  for (let i = 0; i < 4; i++) prop(R, "old_tyre", gx + 2.9, 0.03 + i * 0.22, gz - 1.9, i * 1.1, 1.0);
  // car on the lift in bay 1
  const lifted = makeRealCar("teslamodel3", { color: "#1f4fa8" }); lifted.position.set(gx + 6.2, 0.9, gz + 4.3); R.add(lifted);
  for (const s of [-1, 1]) Bs(R, 4.6, 0.15, 0.4, metal("#e1b81a", 0.5), gx + 6.2, 0.74, gz + 4.3 + s * 0.75, 0.03);
  for (const s of [-1, 1]) cyl(R, 0.12, 0.12, 0.8, metal("#e1b81a", 0.5), gx + 6.2 + s * 1.6, 0.4, gz + 4.3);
  lifted.userData.driver = false;
  // ---- the queue: every car in town, snow on the roof, waiting for air
  const snowCarM = new THREE.MeshStandardMaterial({ color: "#f6f9ff", roughness: 0.72, normalMap: photo("snow_02_n.jpg", 1, 1, false) });
  // real everyday cars (Webots library, Apache-2.0), see-through glass, snow on roof/hood/trunk only
  const Q: [RealCar, string][] = [["teslamodel3", "#a50f18"], ["teslamodel3", "#8d949c"], ["mercedesbenzsprinter", "#eef0f2"], ["teslamodel3", "#1f4f8f"], ["teslamodel3", "#f3f3f1"], ["mercedesbenzsprinter", "#9a1b1f"], ["teslamodel3", "#18191c"]];
  let cursor = -32.3; const queue: THREE.Group[] = [];
  // drivers: the Japan short cast (the rookie driver with hands on the wheel, then the extras), each with a reaction
  Q.forEach(([t, c], i) => { const [who, fc] = DRV[i % DRV.length]; const car = makeRealCar(t, { color: c, snow: snowCarM, lights: true, driver: { who, face: fc } }); const zc = cursor + (car.userData.front ?? 2.3); car.position.set(2.4, 0, zc); car.rotation.y = Math.PI / 2; R.add(car); queue.push(car); cursor = zc - (car.userData.rear ?? -2.3) + 1.6; });
  // POV car at the back of the queue
  povCar = makeCar("hatch", { color: "#3b6fb5", interior: true, rhd: false, plateStyle: "us" }); addDashboard(povCar, { rhd: false, mph: 0, rpm: 0.0, gear: "P", msg1: "LOW TIRE", msg2: "PRESSURE" });
  povCar.position.set(2.4, 0, cursor + 2.0); povCar.rotation.y = Math.PI / 2; R.add(povCar);
  const hood = new THREE.Mesh(rbox(1.0, 0.05, 1.38, 0.025), snowCarM); hood.position.set(1.38, 0.925, 0); hood.rotation.z = -0.16; hood.userData.noInk = true; povCar.add(hood);
  // parked cars on the far kerb, buried
  ([["teslamodel3", "#141518"], ["mercedesbenzsprinter", "#2b3f63"], ["teslamodel3", "#5b3a7a"]] as [RealCar, string][]).forEach(([t, c], i) => { const car = makeRealCar(t, { color: c, snow: snowCarM }); car.position.set(-3.1, 0, 14 - i * 16); car.rotation.y = -Math.PI / 2; R.add(car); });
  // ---- tire gauge on the first car's front-left valve (car at x 2.4, z -30, facing -z: its left side is world -x)
  const gauge = new THREE.Group(); { const c0 = queue[0]; gauge.position.set(1.47, 0.2, -0.995); gauge.rotation.y = -Math.PI / 2; c0.add(gauge); }
  const gm = metal("#cfd3d8", 0.22); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 40), gm); body.rotation.z = Math.PI / 2; body.position.set(-0.11, 0.04, 0); gauge.add(body);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.048, 40), new THREE.MeshStandardMaterial({ map: gaugeTex(), roughness: 0.3 })); face.position.set(-0.127, 0.04, 0); face.rotation.y = -Math.PI / 2; gauge.add(face);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 12), gm); stem.rotation.z = Math.PI / 2; stem.position.set(-0.05, 0.01, 0); gauge.add(stem);
  gauge.traverse((o) => (o.userData.noInk = true));
  // ---- the boat on its trailer behind the garage lot
  const boat = new THREE.Group(); boat.position.set(14.5, 0, -58); boat.rotation.y = 0.25; R.add(boat);
  const hull = new THREE.Mesh(hullGeo(), new THREE.MeshPhysicalMaterial({ color: "#f7f7f4", roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 })); hull.position.y = 0.62; hull.castShadow = true; boat.add(hull);
  const stripe = new THREE.Mesh(hullGeo(5.42, 1.06), new THREE.MeshPhysicalMaterial({ color: "#13294b", roughness: 0.2, clearcoat: 1 })); stripe.scale.set(1, 0.18, 1); stripe.position.y = 0.62 + 0.62; boat.add(stripe);
  B(boat, 1.6, 0.5, 1.5, "#e9e4d8", -0.6, 1.75, 0, 0.12); B(boat, 1.0, 0.45, 1.4, "#e9e4d8", -1.8, 1.72, 0, 0.12);   // seats
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.5), new THREE.MeshPhysicalMaterial({ color: "#9fc3dd", roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); ws.position.set(0.55, 1.85, 0); ws.rotation.set(0, Math.PI / 2, 0.55); boat.add(ws);
  Bs(boat, 0.55, 0.9, 0.42, "#1b1c1f", -2.95, 1.15, 0, 0.1); B(boat, 0.18, 0.9, 0.12, "#2a2c30", -2.95, 0.75, 0, 0.04);   // outboard
  for (const s of [1, -1]) { const nm = panel(boat, 1.7, 0.42, new THREE.MeshStandardMaterial({ map: nameTex("WINTER"), transparent: true, roughness: 0.4 }), 1.25, 1.33, s * 0.99, s > 0 ? 0.0 : Math.PI); nm.rotation.x = s * -0.06; nm.renderOrder = 2; }
  const bsnow = new THREE.Mesh(rbox(1.5, 0.1, 1.3, 0.05), capM); bsnow.position.set(-0.6, 2.04, 0); boat.add(bsnow);
  for (const s of [1, -1]) B(boat, 4.8, 0.12, 0.12, "#3a3d42", -0.2, 0.5, s * 0.6, 0.03);
  B(boat, 2.4, 0.1, 0.1, "#3a3d42", 3.2, 0.45, 0, 0.03);
  for (const s of [1, -1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 28), std("#1a1a1c", 0.9)); wh.rotation.x = Math.PI / 2; wh.position.set(-0.6, 0.34, s * 0.95); boat.add(wh);
    const fender = new THREE.Mesh(rbox(0.9, 0.06, 0.32, 0.02), metal("#c9ced6", 0.3)); fender.position.set(-0.6, 0.76, s * 0.95); boat.add(fender); }
  const tag = panel(boat, 0.8, 0.5, new THREE.MeshStandardMaterial({ map: ctex("w_tag", 256, 160, (g) => { g.fillStyle = "#ffd21a"; g.fillRect(0, 0, 256, 160); g.fillStyle = "#b3141c"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "NEW!", 128, 82, 96, 220, LAT, "900"); }), roughness: 0.6, side: THREE.DoubleSide }), 2.6, 1.55, 0, Math.PI / 2);
  tag.rotation.z = 0.15;
  boat.traverse((o) => { o.userData.noInk = true; if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true; });

  // ---- real downloaded car models on the garage apron (for comparison with the code-built ones)
  const fitLen = (g: THREE.Object3D, len: number) => { const b = new THREE.Box3().setFromObject(g), sz = b.getSize(new THREE.Vector3()); const k = len / Math.max(sz.x, sz.z); g.scale.multiplyScalar(k); const b2 = new THREE.Box3().setFromObject(g); g.position.y -= b2.min.y; };
  const fsrc = gltfCache.get("car_ferrari"); if (fsrc) { const f = fsrc.clone(true); const wrap = new THREE.Group(); wrap.add(f); fitLen(f, 4.53);
    const paint = new THREE.MeshPhysicalMaterial({ color: "#b0101c", metalness: 0.9, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.03 }), rim = new THREE.MeshStandardMaterial({ color: "#d8dce2", metalness: 1, roughness: 0.25 }), glass = new THREE.MeshPhysicalMaterial({ color: "#20262c", metalness: 0.2, roughness: 0.05, transmission: 0.4, transparent: true, opacity: 0.7 });
    f.traverse((o) => { const m = o as THREE.Mesh; o.userData.noInk = true; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; if (o.name === "body") m.material = paint; else if (/^rim_/.test(o.name) || o.name === "trim") m.material = rim; else if (o.name === "glass") m.material = glass; });
    wrap.position.set(7.0, 0.13, -43.0); wrap.rotation.y = -Math.PI / 2; R.add(wrap); }
  const csrc = gltfCache.get("car_concept"); if (csrc) { const c = csrc.clone(true); const wrap = new THREE.Group(); wrap.add(c); fitLen(c, 4.6); c.traverse((o) => { o.userData.noInk = true; o.castShadow = o.receiveShadow = true; });
    wrap.position.set(7.0, 0.13, -36.8); wrap.rotation.y = -Math.PI / 2; R.add(wrap); }

  let ready = false;
  return { root: R, update: () => {
    setDashText(povCar!, "LOW TIRE", "PRESSURE");
    if (ready) return; ready = true;
    // realistic look: drop the toon ink hulls, photo sky as background + reflections, hide the painted sky and clouds
    const dead: THREE.Object3D[] = []; R.traverse((o) => { if (o.userData.outline) dead.push(o); }); dead.forEach((o) => o.parent?.remove(o));
  } };
}

const camPos = new THREE.Vector3();
function look(scene: THREE.Scene) {
  const env = photo("sky.jpg", 1, 1); env.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = env;
  if (!skyDome) { const t = photo("sky.jpg", -1, 1); t.wrapS = THREE.RepeatWrapping; t.offset.x = 1; skyDome = new THREE.Mesh(new THREE.SphereGeometry(2500, 64, 32), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
    skyDome.renderOrder = -20; skyDome.frustumCulled = false; skyDome.userData.noInk = true; scene.add(skyDome); }
  skyDome.position.copy(camPos);
  // soft bright daylight like the reference: neutral white fill from the snow, softer warm-white sun, more sky light
  scene.traverse((o) => { const h = o as THREE.HemisphereLight, d = o as THREE.DirectionalLight;
    if (h.isHemisphereLight) { h.groundColor.set("#f3f1ec"); h.color.set("#f1f4f8"); h.intensity = 1.55; }
    if (d.isDirectionalLight) { d.color.set("#fff4e6"); d.intensity = 2.9; if (d.shadow) { d.shadow.radius = 6; d.shadow.bias = -0.0004; } } });
  (scene as unknown as { environmentIntensity: number }).environmentIntensity = 1.15;
  scene.fog = new THREE.Fog("#dfe6ee", 60, 520);
  for (const o of scene.children) { const m = o as THREE.Mesh; if (o !== skyDome && (m.isMesh && (m.material as THREE.Material).type === "ShaderMaterial") || (o.type === "Group" && o.children.length === 26)) o.visible = false; }
}
const shot = (key: string, a: number, pos: V3, lk: V3, fov: number, extra: Record<string, unknown> = {}) => ({
  key, a, tod: "day" as const, sunAz: sunFor(pos, lk), sunEl: SUN_EL, shadowR: 30,
  cam: (u: number, t: number): Cam => { const k = u * 0.25; return { pos: [pos[0] + (lk[0] - pos[0]) * k * 0.08, pos[1], pos[2] + (lk[2] - pos[2]) * k * 0.08] as V3, look: lk, fov }; }, ...extra });

const SHOTS = [
  shot("w_wide", 0, [-3.6, 1.5, 30], [3.2, 2.0, -38], 48),
  shot("w_garage", 3, [-2.6, 2.0, -14], [11, 3.0, -42], 50),
  shot("w_red", 6, [0.3, 1.35, -35.6], [2.4, 1.0, -30.3], 42, { dof: 0.5 }),
  { key: "w_pov", a: 9, tod: "day" as const, near: 0.02, sunEl: SUN_EL, sunAz: SUN_AZ + Math.PI / 2, autoDrivers: true,
    cam: (): Cam => { const c = povCar!; const e = c.localToWorld((c.userData.eye as THREE.Vector3).clone()), l = c.localToWorld((c.userData.look as THREE.Vector3).clone());
      return { pos: [e.x, e.y, e.z], look: [l.x, l.y - 0.12, l.z], fov: 78 }; } },
  shot("w_tire", 12, [-0.35, 0.62, -33.5], [1.5, 0.33, -31.35], 36, { dof: 1.4, near: 0.02, focus: [1.33, 0.24, -31.32] as V3, shadowR: 8 }),
  shot("w_real", 18, [1.2, 1.5, -48.5], [7.0, 0.7, -40.0], 46),
  shot("w_real2", 21, [3.2, 1.0, -45.6], [7.0, 0.6, -43.0], 40),
  shot("w_boat", 15, [7.6, 2.3, -66.5], [14.5, 1.0, -58], 42, { dof: 0.4 }),
];
export const SETS: SetModule[] = [{
  name: "winter", ink: 0.0001, grade: { sat: -0.1, con: -0.12, bright: 0.07, vig: 0.1, bloom: 0.35 }, build: (root) => { const inst = build(root); const up = inst.update; let sc: THREE.Scene | null = null;
    return { root: inst.root, update: (ctx) => { up(); if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } camPos.copy(ctx.cam.position); look(sc); } }; },
  shots: SHOTS,
}];
