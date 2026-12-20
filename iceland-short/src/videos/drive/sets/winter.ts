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
import { makeRealCar, preloadRealCars, preloadDriver, preloadPax, poseRealCar, standCard, RealCar } from "../realcars";
import { garageInterior, garageFront } from "./winterGarage";
import { shop, ShopSpec, phMat, WB, blob } from "./winterTown";
import { needPH, ph } from "./phProps";
needPH(["street_lamp_01", "fire_hydrant", "metal_trash_can", "utility_box_01", "painted_wooden_bench", "water_manhole_cover", "exterior_aircon_unit", "security_light", "planter_box_01", "potted_plant_01", "old_military_compressor", "hand_truck", "Barrel_01", "cardboard_box_01", "plastic_broom", "korean_fire_extinguisher_01", "power_box_01", "garden_hose_wall_mounted_01"]);
preloadRealCars();
const DRV: [string, string][] = [["earl", "m_worried"], ["hank", "m_shock"], ["walt", ""], ["benny", "m_worried"], ["lou", "m_angry"], ["frank", ""], ["dale", "m_smirk"]];
for (const [w, f] of DRV) preloadDriver(w, f);
preloadDriver("lou", "m_happy");
// kids riding along (boys from the same cast kit): [who, face]
const KIDS: [string, string][] = [["timmy", "m_happy"], ["sam", ""], ["leo", "m_shock"], ["max", "m_happy"], ["timmy", "m_shock"], ["sam", "m_happy"], ["leo", ""], ["max", ""]];
for (const [w, f] of KIDS) preloadPax(w, f);
preloadPax("ron", "");

// sky photo: the sun sits at u = 0.6 of the panorama, ~22 deg up -> world azimuth atan2(x, z)
const SUN_AZ = Math.atan2(Math.cos(0.2 * Math.PI), Math.sin(0.2 * Math.PI)), SUN_EL = 22;
const sunFor = (pos: V3, look: V3) => SUN_AZ - Math.atan2(look[0] - pos[0], look[2] - pos[2]);

const texCache = new Map<string, THREE.Texture>(), gltfCache = new Map<string, THREE.Group>();
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
const TEX_FILES = ["snow_02.jpg", "snow_02_n.jpg", "asphalt_snow.jpg", "asphalt_snow_n.jpg", "sky.jpg", "sky_only.jpg"], PROPS = ["tire_pump", "metal_toolbox", "old_tyre"];
const baseTex = new Map<string, THREE.Texture>();
for (const f of TEX_FILES) PRE.push(new THREE.TextureLoader().loadAsync(staticFile("winter/" + f)).then((t) => { baseTex.set(f, t); }));
const draco = new DRACOLoader(); draco.setDecoderPath(staticFile("winter/draco/"));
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

const shopWallTex = () => ctex("w_workshop", 1536, 512, (g) => {
  g.fillStyle = "#8d969e"; g.fillRect(0, 0, 1536, 512); g.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 0; y < 512; y += 32) g.fillRect(0, y, 1536, 2); for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? 0 : 32; x < 1536; x += 64) g.fillRect(x, y, 2, 32);
  g.fillStyle = "#3f6fa3"; g.fillRect(0, 300, 1536, 10);
  for (const px of [80, 560, 1040]) { g.fillStyle = "#c8a878"; g.fillRect(px, 70, 400, 200); g.fillStyle = "rgba(60,40,20,0.35)"; for (let y = 82; y < 270; y += 16) for (let x = px + 12; x < px + 400; x += 16) g.fillRect(x, y, 3, 3);
    g.fillStyle = "#2b2e33"; for (let i = 0; i < 7; i++) { const x = px + 30 + i * 52; g.fillRect(x, 100, 10, 90 + (i % 3) * 25); g.fillRect(x - 8, 92, 26, 14); } g.fillStyle = "#b3141c"; g.fillRect(px + 40, 220, 120, 30); }
  g.fillStyle = "#1c1c1e"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(120 + i * 150, 430, 62, 62, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = "#55595f"; g.beginPath(); g.ellipse(120 + i * 150, 430, 30, 30, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = "#1c1c1e"; }
  g.fillStyle = "#ffd21a"; g.fillRect(1250, 40, 230, 140); g.fillStyle = "#111"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "CHECK", 1365, 85, 50, 200, LAT, "900"); fit(g, "YOUR PSI", 1365, 140, 44, 200, LAT, "900");
});
let povCar: THREE.Group | null = null;
// plowed snowbank: a long mound with lumpy noise (x across, z along)
function bank(x: number, z0: number, z1: number, m: THREE.Material, seed: number) {
  const L = Math.abs(z1 - z0), g = new THREE.PlaneGeometry(1.9, L, 20, Math.ceil(L * 3)); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.95, w = p.getZ(i), n = Math.sin(w * 0.9 + seed) * 0.55 + Math.sin(w * 2.3 + u * 1.5 + seed * 3) * 0.25 + Math.sin(w * 5.1 - u * 3) * 0.05;
    const prof = Math.max(0, 1 - u * u) ** 0.7; p.setY(i, prof * (0.5 + 0.12 * n) - 0.04); p.setX(i, p.getX(i) + n * 0.05); }
  g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.position.set(x, 0, (z0 + z1) / 2); o.receiveShadow = o.castShadow = true; o.userData.noInk = true; return o;
}
let skyDome: THREE.Mesh | null = null;

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const snowM = new THREE.MeshStandardMaterial({ map: photo("snow_02.jpg", 60, 60), normalMap: photo("snow_02_n.jpg", 60, 60, false), roughness: 0.82, color: "#ffffff" });
  flat(R, 600, 600, snowM, 0, 0, -100);
  // clean grey asphalt (Poly Haven asphalt_02, 3.5 m per repeat) with a double yellow centre line and white edge lines
  const road = phMat("asphalt_02", 3.5, { rx: 10 / 3.5, ry: 420 / 3.5, bright: 1.3, rough: 0.78, env: 0.35, nscale: 0.8 });
  flat(R, 10, 420, road, 0, 0.02, -110);
  const yl = new THREE.MeshStandardMaterial({ color: "#e2b53a", roughness: 0.55, transparent: true, opacity: 0.92 }), wl = new THREE.MeshStandardMaterial({ color: "#f1f1ec", roughness: 0.55, transparent: true, opacity: 0.9 });
  for (const x of [-0.11, 0.11]) flat(R, 0.11, 420, yl, x, 0.028, -110);
  for (const x of [-4.45, 4.45]) flat(R, 0.13, 420, wl, x, 0.028, -110);
  // a light dusting of blown snow along both kerbs
  const dust = new THREE.MeshStandardMaterial({ map: photo("snow_02.jpg", 1, 60), color: "#f2f6fb", roughness: 0.9, transparent: true, opacity: 0.85 });
  for (const s of [-1, 1]) flat(R, 0.45, 420, dust, s * 4.85, 0.03, -110);
  const capM = new THREE.MeshStandardMaterial({ color: "#f4f8ff", roughness: 0.78 });
  const bankM = new THREE.MeshStandardMaterial({ map: photo("snow_02.jpg", 1, 40), normalMap: photo("snow_02_n.jpg", 1, 40, false), color: "#f4f8fd", roughness: 0.95, envMapIntensity: 0.5 });
  for (const s of [-1, 1]) {
    // plowed snowbank along the kerb (gap at the garage driveway), sidewalk, kerb
    for (const [z0, z1] of (s > 0 ? [[58, -29], [-51, -320]] : [[58, -320]])) R.add(bank(s * 5.6, z0, z1, bankM, s));
    B(R, 0.25, 0.16, 420, "#b9bcc0", s * 5.05, 0.08, -110, 0.02);
    flat(R, 3, 420, phMat("asphalt_04", 2, { rx: 1.5, ry: 210, bright: 1.25, rough: 0.85 }), s * 7.4, 0.12, -110);
    for (let z = 46; z > -90; z -= 1.6) flat(R, 3, 0.025, new THREE.MeshStandardMaterial({ color: "#7e7f80", roughness: 0.9 }), s * 7.4, 0.125, z);
  }
  // street lights: Poly Haven post lanterns (3.9 m, real small-town scale) at the kerb, none in front of Ron's sign
  for (let z = 44; z > -300; z -= 22) for (const sd of [-1, 1]) { const lz = z + (sd > 0 ? 11 : 0); if (sd > 0 && lz < -24 && lz > -56) continue;
    ph(R, "street_lamp_01", sd * 5.55, 0.12, lz, { ry: sd > 0 ? Math.PI : 0 }); }
  // street furniture: hydrants, bins, benches, planters, utility boxes; manholes in the road
  const furn: [string, number, number, number][] = [["fire_hydrant", 5.6, 4, 0], ["metal_trash_can", -5.75, 9, 0.4], ["painted_wooden_bench", -8.6, 2.5, Math.PI / 2], ["planter_box_01", -8.7, 6.2, Math.PI / 2],
    ["metal_trash_can", 5.75, -21.5, 1.2], ["painted_wooden_bench", 8.5, -16.5, -Math.PI / 2], ["utility_box_01", 8.6, -20.4, -Math.PI / 2], ["fire_hydrant", -5.6, -27, 0.3],
    ["planter_box_01", -8.7, -12.5, Math.PI / 2], ["metal_trash_can", -5.75, -46, 2], ["fire_hydrant", 5.6, -57.5, 1], ["painted_wooden_bench", 8.5, -64, -Math.PI / 2],
    ["planter_box_01", 8.7, -70, -Math.PI / 2], ["utility_box_01", -8.6, -60, Math.PI / 2], ["painted_wooden_bench", -8.6, -78, Math.PI / 2], ["metal_trash_can", 5.75, -84, 0.7]];
  for (const [n, x, z, ry] of furn) ph(R, n, x, 0.12, z, { ry });
  for (const z of [12, -36, -88]) ph(R, "water_manhole_cover", 1.3, 0.02, z, { ry: z });
  // shops both sides (photo-less but lit windows), snow on every roof
  const specs: ShopSpec[] = [
    { name: "DINER", wall: "beige_wall_001", wallTint: "#f2e6d6", trim: "#2a5f8f", awn: "#2a6db0", band: "#1f4466", floors: 2, blade: true },
    { name: "HARDWARE", wall: "red_brick_03", trim: "#2f5a36", awn: "#2f7d3a", band: "#24432a", floors: 3 },
    { name: "BAKERY", wall: "beige_wall_001", wallTint: "#f7efe0", trim: "#8a1f24", awn: "#b3141c", band: "#6d1519", floors: 2, blade: true },
    { name: "BARBER", wall: "brick_wall_02", trim: "#23272b", awn: "#1d1f22", band: "#1d1f22", floors: 2 },
    { name: "POST OFFICE", wall: "red_brick_03", trim: "#e9e4d8", awn: "#13294b", band: "#13294b", floors: 3 },
    { name: "BOOKS", wall: "beige_wall_001", wallTint: "#d9e2e4", trim: "#5d2a52", awn: "#7a2f6a", band: "#4d2244", floors: 2, blade: true },
  ];
  const shopAt = (x: number, z: number, i: number, face: number) => {
    const g = shop(specs[i % specs.length], 11.6, 10, i); g.position.set(x, 0, z); g.rotation.y = face < 0 ? Math.PI / 2 : -Math.PI / 2; R.add(g);
  };
  let n = 0; for (let z = 34; z > -260; z -= 12.5) { shopAt(-9, z, n++, -1); if (z > -26 || z < -76) shopAt(9, z, n + 3, 1); }
  // ---- Ron's garage (right side, z -31 .. -49), two bays facing the street
  const gx = 9.2, gz = -40, GW = 19, GH = 7.3, GD = 14;   // tall header: the sign sits clear between the door tops and the cornice
  const gwall = phMat("red_brick_03", 1.6, { nscale: 1.2 }), gtrim = new THREE.MeshStandardMaterial({ color: "#e9e4d8", roughness: 0.6 });
  const G = new THREE.Group(); R.add(G);
  for (const [zz, ww] of [[gz + 8.6, 1.8], [gz, 1.6], [gz - 8.6, 1.8]] as [number, number][]) WB(G, 0.6, GH, ww, gwall, gx + 0.3, 0, zz);
  WB(G, 0.6, GH - 4.6, GW, gwall, gx + 0.3, 4.6, gz);
  WB(G, GD, GH, 0.4, gwall, gx + GD / 2, 0, gz + GW / 2); WB(G, GD, GH, 0.4, gwall, gx + GD / 2, 0, gz - GW / 2); WB(G, 0.4, GH, GW, gwall, gx + GD, 0, gz);
  // trim: cornice, door surrounds, concrete pier bases, gutter + downpipes, lamps over the bays
  B(G, 0.9, 0.3, GW + 0.6, gtrim, gx + 0.15, GH - 0.1, gz, 0.03);
  for (const zz of [gz + 8.6, gz, gz - 8.6]) B(G, 0.7, 0.5, zz === gz ? 1.7 : 1.9, new THREE.MeshStandardMaterial({ color: "#a9a7a2", roughness: 0.9 }), gx + 0.3, 0.25, zz, 0.02);
  for (const bz of [gz + 4.3, gz - 4.3]) { B(G, 0.16, 0.18, 7.0, gtrim, gx - 0.04, 4.6, bz, 0.02);
    for (const s of [-1, 1]) { B(G, 0.25, 0.12, 0.12, metal("#2b2e33", 0.4), gx - 0.1, 4.98, bz + s * 2.4, 0.01); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.17, 18, 1, true), metal("#2b2e33", 0.4)); sh.position.set(gx - 0.25, 4.88, bz + s * 2.4); sh.userData.noInk = true; G.add(sh); } }
  cyl(G, 0.07, 0.07, 19.4, metal("#8a8f95", 0.4), gx - 0.15, GH + 0.05, gz).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) cyl(G, 0.05, 0.05, GH, metal("#8a8f95", 0.4), gx - 0.1, GH / 2, gz + s * 9.4);
  Bs(G, GD, 0.3, GW, "#6f747a", gx + GD / 2, GH, gz, 0.03);
  const roofSnow = new THREE.Mesh(rbox(GD + 0.5, 0.4, GW + 0.5, 0.18), capM); roofSnow.position.set(gx + GD / 2, GH + 0.45, gz); roofSnow.castShadow = true; roofSnow.userData.noInk = true; G.add(roofSnow);
  const GI = garageInterior(gx, gz, GW, GH, GD); G.add(GI.group); G.add(garageFront(gx, gz));
  // roll-up doors (half up, ribbed) + warm work lights inside
  for (const bz of [gz + 4.3, gz - 4.3]) {
    // roll-up shutter, half open (Poly Haven painted_metal_shutter), bottom rail + handle
    panel(G, 6.9, 0.85, phMat("painted_metal_shutter", 1, { rx: 2, ry: 0.4, bright: 1.35, rough: 0.5, env: 0.9 }), gx + 0.32, 4.175, bz, -Math.PI / 2);
    B(G, 0.12, 0.1, 6.9, metal("#9aa0a7", 0.35), gx + 0.3, 3.75, bz, 0.01); B(G, 0.08, 0.05, 0.4, metal("#2b2e33", 0.4), gx + 0.24, 3.83, bz, 0.01);
    for (const s of [-1, 1]) B(G, 0.1, 4.6, 0.08, metal("#9aa0a7", 0.35), gx + 0.3, 2.3, bz + s * 3.42, 0.01);   // door tracks
    B(G, 0.35, 0.35, 7.0, metal("#b9bec4", 0.4), gx + 0.45, 4.75, bz, 0.05);
    const pl = new THREE.PointLight("#ffe7c2", 60, 16, 1.6); pl.position.set(gx + 4.5, GH - 1.2, bz); G.add(pl);
  }
  // the sign: a 10 cm deep box (metal edge) carrying the printed face, mounted on two rails, clear of doors, lamps and bay numbers
  { const SW = 8.0, SH = 1.9, SY = 6.02; B(G, 0.1, SH + 0.08, SW + 0.08, metal("#d9dce0", 0.35), gx - 0.06, SY, gz, 0.02);
    for (const ry of [SY - 0.55, SY + 0.55]) B(G, 0.06, 0.06, SW - 0.6, metal("#3a3d42", 0.4), gx + 0.02, ry, gz, 0.01);
    panel(G, SW, SH, new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.5, envMapIntensity: 0.5 }), gx - 0.115, SY, gz, -Math.PI / 2); }
  // concrete apron from the road to the bays
  flat(R, 4.6, 18, phMat("asphalt_04", 2, { rx: 2.3, ry: 9, bright: 1.15, rough: 0.8 }), 7.0, 0.13, gz);
  // sandwich board on the sidewalk: "$20 PER TIRE"
  const bd = new THREE.Group(); bd.position.set(6.4, 0.12, gz + 11); bd.rotation.y = -0.5; R.add(bd);
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.7, side: THREE.DoubleSide })); p.position.set(s * 0.17, 0.48, 0); p.rotation.set(0, -Math.PI / 2, s * 0.2); bd.add(p); }
  // air pump + props from Poly Haven
  Bs(R, 0.55, 1.4, 0.45, "#c0161e", 8.1, 0.12, gz - 10.2, 0.05); cyl(R, 0.03, 0.03, 1.3, "#111", 8.1, 0.8, gz - 9.9);
  prop(R, "tire_pump", gx + 1.6, 0.05, gz + 1.9, 0.6, 1.0);
  prop(R, "metal_toolbox", gx + 12.75, 0.97, gz - 4.6, -1.2, 1.0);
  for (let i = 0; i < 4; i++) prop(R, "old_tyre", gx + 12.2, 0.05 + i * 0.22, gz + 7.6, i * 0.7, 1.0);
  for (let i = 0; i < 3; i++) prop(R, "old_tyre", gx + 11.4, 0.05 + i * 0.22, gz + 8.1, i * 1.1, 1.0);
  // bay 1: a car up on the lift (nose in). Bay 2: a serviced car, backed in, that drives out and turns onto the road
  const lifted = makeRealCar("teslamodel3", { color: "#1f4fa8", shadow: false }); lifted.position.set(GI.lift[0][0], GI.lift[0][1], GI.lift[0][2]); R.add(lifted);
  const leaver = makeRealCar("teslamodel3", { color: "#2f6b45", lights: true, driver: { who: "lou", face: "m_happy" }, pax: [{ who: "max", face: "m_happy", seat: 2 }] }); R.add(leaver);
  // Ron at the door of bay 1, by the price board
  const ronC = standCard("ron", "", 0.42); ronC.position.set(7.5, 0.13, gz - 1.3); R.add(ronC);
  // ---- the queue: every car in town, snow on the roof, waiting for air
  const snowCarM = new THREE.MeshStandardMaterial({ color: "#f6f9ff", roughness: 0.72, normalMap: photo("snow_02_n.jpg", 1, 1, false) });
  // real everyday cars (Webots library, Apache-2.0), see-through glass, snow on roof/hood/trunk only
  const Q: [RealCar, string][] = [["teslamodel3", "#7c1c20"], ["teslamodel3", "#8d949c"], ["mercedesbenzsprinter", "#eef0f2"], ["teslamodel3", "#1f4f8f"], ["teslamodel3", "#f3f3f1"], ["mercedesbenzsprinter", "#9a1b1f"], ["teslamodel3", "#18191c"]];
  let cursor = -32.3; const queue: THREE.Group[] = [];
  // drivers: the Japan short cast (the rookie driver with hands on the wheel, then the extras), each with a reaction
  // kids in the back seats (a full minibus in the vans)
  const PAX: number[][] = [[2], [0], [1, 2, 3, 4, 5], [], [1, 2], [1, 2, 4], []];
  let kc = 0; const baseZ: number[] = [];
  Q.forEach(([t, c], i) => { const [who, fc] = DRV[i % DRV.length]; const pax = PAX[i].map((seat) => { const [kw, kf] = KIDS[kc++ % KIDS.length]; return { who: kw, face: kf, seat }; });
    const car = makeRealCar(t, { color: c, snow: false, lights: true, driver: { who, face: fc }, pax }); const zc = cursor + (car.userData.front ?? 2.3); car.position.set(2.4, 0, zc); car.rotation.y = Math.PI / 2; R.add(car); queue.push(car); baseZ.push(zc); cursor = zc - (car.userData.rear ?? -2.3) + 1.6; });
  // POV car at the back of the queue
  povCar = makeCar("hatch", { color: "#3b6fb5", interior: true, rhd: false, plateStyle: "us" }); addDashboard(povCar, { rhd: false, mph: 0, rpm: 0.0, gear: "P", msg1: "LOW TIRE", msg2: "PRESSURE" });
  povCar.position.set(2.4, 0, cursor + 2.0); povCar.rotation.y = Math.PI / 2; R.add(povCar);
  const hood = new THREE.Mesh(rbox(1.0, 0.05, 1.38, 0.025), snowCarM); hood.position.set(1.38, 0.925, 0); hood.rotation.z = -0.16; hood.userData.noInk = true; povCar.add(hood);
  // parked cars on the far kerb, buried
  ([["teslamodel3", "#141518"], ["mercedesbenzsprinter", "#2b3f63"], ["teslamodel3", "#5b3a7a"]] as [RealCar, string][]).forEach(([t, c], i) => { const car = makeRealCar(t, { color: c, snow: false }); car.position.set(-3.1, 0, 14 - i * 16); car.rotation.y = -Math.PI / 2; R.add(car); });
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

  let ready = false;
  const sm = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); }, TR = 0.36;
  // the serviced car's way out: straight out of bay 2, a right turn (radius 4.5 m) into the near lane, then down the road
  const leave = (t: number) => {
    const x0 = GI.lift[1][0], z0 = GI.lift[1][2], A0 = x0 - 6.9, AR = 4.5, AL = AR * Math.PI / 2;
    const dd = t < 3 ? 0 : 2 + 4.5 * (Math.min(t, 6.8) - 3);   // metres driven from the lift
    let x: number, z: number, hx: number, hz: number;
    if (dd < A0) { x = x0 - dd; z = z0; hx = -1; hz = 0; }
    else if (dd < A0 + AL) { const a = (dd - A0) / AR; x = 6.9 - AR * Math.sin(a); z = z0 - AR + AR * Math.cos(a); hx = -Math.cos(a); hz = -Math.sin(a); }
    else { x = 6.9 - AR; z = z0 - AR - (dd - A0 - AL); hx = 0; hz = -1; }
    const steer = -Math.atan(2.875 / AR) * sm((dd - A0 + 1.5) / 1.5) * (1 - sm((dd - A0 - AL + 1.2) / 1.5));
    const y = x > 9.3 ? 0.05 : x > 5.2 ? 0.13 : 0.13 - 0.11 * sm((5.2 - x) / 0.8);
    leaver.position.set(x, y, z); leaver.rotation.y = Math.atan2(-hz, hx); poseRealCar(leaver, steer, dd / TR);
  };
  return { root: R, update: (t = 0) => {
    // the queue creeps up one car length at the start; in the red car's close-up it rolls the last metre and steers in
    queue.forEach((car, i) => { let off = t < 3 ? 1.4 * (1 - sm((t - 0.3 - i * 0.22) / 1.3)) : 0, steer = t < 3 ? 0.05 * Math.sin((t + i) * 2.1) * (off > 0.02 && off < 1.38 ? 1 : 0) : 0, yaw = 0;
      if (i === 0 && t >= 6 && t < 9) { const u = (t - 6.2) / 1.9; off = 1.5 * (1 - sm(u)); steer = -0.42 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * 1.15))); yaw = -0.07 * Math.sin(Math.PI * sm(u)); }
      car.position.z = baseZ[i] + off; car.rotation.y = Math.PI / 2 + yaw; poseRealCar(car, steer, -off / TR); });
    leave(t);
    setDashText(povCar!, "LOW TIRE", "PRESSURE");
    if (ready) return; ready = true;
    // realistic look: drop the toon ink hulls, photo sky as background + reflections, hide the painted sky and clouds
    const dead: THREE.Object3D[] = []; R.traverse((o) => { if (o.userData.outline) dead.push(o); }); dead.forEach((o) => o.parent?.remove(o));
  } };
}

const camPos = new THREE.Vector3();
/** The winter look (photo sky dome + reflections, sun/fill, haze) for dev harnesses that build only part of the town. */
export function applyWinterLook(scene: THREE.Scene, p: THREE.Vector3) { camPos.copy(p); look(scene); }
function look(scene: THREE.Scene) {
  const env = photo("sky_only.jpg", 1, 1); env.mapping = THREE.EquirectangularReflectionMapping;   // sky only: the horizon is modelled, never a photo of ground or trees
  scene.environment = env;
  if (!skyDome) { const t = photo("sky_only.jpg", -1, 1); t.wrapS = THREE.RepeatWrapping; t.offset.x = 1; skyDome = new THREE.Mesh(new THREE.SphereGeometry(2500, 64, 32), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
    skyDome.renderOrder = -20; skyDome.frustumCulled = false; skyDome.userData.noInk = true; scene.add(skyDome); }
  skyDome.position.copy(camPos);
  // soft bright daylight like the reference: neutral white fill from the snow, softer warm-white sun, more sky light
  scene.traverse((o) => { const h = o as THREE.HemisphereLight, d = o as THREE.DirectionalLight;
    if (h.isHemisphereLight) { h.groundColor.set("#c9ccd0"); h.color.set("#c4d6ee"); h.intensity = 0.62; }
    if (d.isDirectionalLight) { d.color.set("#ffe6c8"); d.intensity = 5.2; if (d.shadow) { d.shadow.radius = 3; d.shadow.bias = -0.0003; } } });
  (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.72;
  scene.fog = new THREE.Fog("#c3d1e0", 28, 330);   // aerial haze: distant blocks fade to the sky colour
  for (const o of scene.children) { const m = o as THREE.Mesh; if (o !== skyDome && (m.isMesh && (m.material as THREE.Material).type === "ShaderMaterial") || (o.type === "Group" && o.children.length === 26)) o.visible = false; }
}
const shot = (key: string, a: number, pos: V3, lk: V3, fov: number, extra: Record<string, unknown> = {}) => ({
  key, a, tod: "day" as const, sunAz: sunFor(pos, lk), sunEl: SUN_EL, shadowR: 30,
  cam: (u: number, t: number): Cam => { const k = u * 0.25; return { pos: [pos[0] + (lk[0] - pos[0]) * k * 0.08, pos[1], pos[2] + (lk[2] - pos[2]) * k * 0.08] as V3, look: lk, fov }; }, ...extra });

const SHOTS = [
  shot("w_wide", 0, [-3.6, 1.5, 30], [3.2, 2.0, -38], 48),
  shot("w_garage", 3, [-6.2, 1.75, -29.5], [9.4, 3.3, -40.6], 47),
  shot("w_red", 6, [0.3, 1.35, -35.6], [2.4, 1.0, -30.3], 42, { dof: 0.5 }),
  { key: "w_pov", a: 9, tod: "day" as const, near: 0.02, sunEl: SUN_EL, sunAz: SUN_AZ + Math.PI / 2, autoDrivers: true,
    cam: (): Cam => { const c = povCar!; const e = c.localToWorld((c.userData.eye as THREE.Vector3).clone()), l = c.localToWorld((c.userData.look as THREE.Vector3).clone());
      return { pos: [e.x, e.y, e.z], look: [l.x, l.y - 0.12, l.z], fov: 78 }; } },
  shot("w_tire", 12, [-0.35, 0.62, -33.5], [1.5, 0.33, -31.35], 36, { dof: 1.4, near: 0.02, focus: [1.33, 0.24, -31.32] as V3, shadowR: 8 }),
  shot("w_real", 18, [1.2, 1.5, -48.5], [7.0, 0.7, -40.0], 46),
  shot("w_real2", 21, [3.2, 1.0, -45.6], [7.0, 0.6, -43.0], 40),
  shot("w_back", 24, [0.4, 1.55, -23.0], [2.4, 1.05, -30.0], 40, { dof: 0.4 }),
  shot("w_cabin", 27, [0.9, 1.3, -30.0], [2.6, 0.95, -30.7], 40, { dof: 0.6, near: 0.02, shadowR: 8 }),
  shot("w_boat", 15, [7.6, 2.3, -66.5], [14.5, 1.0, -58], 42, { dof: 0.4 }),
];
export const SETS: SetModule[] = [{
  name: "winter", ink: 0.0001, grade: { sat: -0.2, con: -0.04, bright: 0.03, vig: 0.14, bloom: 0.3, ao: 2.4, film: true }, build: (root) => { const inst = build(root); const up = inst.update; let sc: THREE.Scene | null = null;
    return { root: inst.root, update: (ctx) => { up(ctx.t); if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } camPos.copy(ctx.cam.position); look(sc); } }; },
  shots: SHOTS,
}];
