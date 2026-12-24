// The night parking lot across the street from Ron's garage (shots 14-17), also usable by day / dusk / dawn.
//
// Layout (set-local metres, y up): the lot spans x -18..18, z -22..6. A snow-covered hedge on a kerbed island runs along
// z = 0 (x -16..3); the entrance aisle is x 3..9. The front row (z 0.6..6) sits against the sidewalk (z 6.5..8.5);
// Dale's cruiser idles in the front row at LOT.cruiser, nose toward the street. The street runs along x at z 8.5..17,
// Ron's garage faces the lot from the far side (facade plane z = 20.5, centred on x = 2). Row A of parked, frosted cars
// (noses to the hedge) is at z -2..-7, row B (noses to the fence) at z -13..-18; a chain-link fence closes the back at
// z = -21.5 with bare trees, houses and a snowy hill behind it. Sodium poles stand in the aisle (z -10), post lanterns
// line the sidewalk, a flood light on a wooden utility pole lights the back rows, overhead cables run along the street.
//
// API
//   preloadLot()                          call at module load (models, textures, cast PNGs, the cruiser)
//   makeLotSet(shots, frame, name?)       a SetModule. frame(t, shot) -> LotFrame says, per frame, the light (day / dusk /
//                                         night / dawn + a dawn blend), the cruiser pose and state, which dash icons are on,
//                                         the cat's face, and the exhaust. Shots are ordinary ShotSpecs in set-local coords.
//   LOT                                   named spots (cruiser idle pose, Dale's crouch behind the hedge, the cat, cameras).
//   lotCruiser()                          the cruiser built by the last lot set (for driver arms, cards, the evidence bag).
import * as THREE from "three";
import { staticFile } from "remotion";
import { SetModule, ShotSpec, Shot, V3 } from "../core";
import { applyWinterLook } from "./winter";
import { phMat, needTex } from "./winterTown";
import { needPH, ph, phPart } from "./phProps";
import { makeRealCar, preloadRealCars, poseRealCar, charMat, shadowTwin, contactShadow, RealCar } from "../realcars";
import { makeCruiser, preloadCruiser, setCruiser, CruiserState } from "./wcruiser";
import { ctex, fit, LAT } from "../kit";

const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
const TEX = new Map<string, THREE.Texture>();
let lotAsked = false;
export function preloadLot() {
  preloadCruiser(); preloadRealCars();
  needPH(["street_lamp_01", "shrub_02", "modular_chainlink_fence", "fire_hydrant", "metal_trash_can", "utility_box_01", "security_light", "concrete_road_barrier", "boulder_01", "water_manhole_cover"]);
  needTex(["asphalt_02", "asphalt_04", "red_brick_03", "brick_wall_02", "painted_metal_shutter", "roof_slates_02", "white_stucco", "painted_brick", "dark_wooden_planks", "concrete_floor_painted", "beige_wall_001", "yellow_plaster_02"]);
  if (lotAsked) return; lotAsked = true;
  for (const f of ["snow_02.jpg", "snow_02_n.jpg"]) PRE.push(new THREE.TextureLoader().loadAsync(staticFile("winter/" + f)).then((t) => { TEX.set(f, t); }).catch(() => undefined));
  for (const f of ["cat", "cat_blink", "cat_look"]) PRE.push(new THREE.TextureLoader().loadAsync(staticFile(`winter/cast/${f}.png`)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX.set(f, t); }).catch(() => undefined));
}
const tex = (f: string, rx: number, ry: number, color = true) => { const b = TEX.get(f); const t = b ? b.clone() : new THREE.Texture(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };

export const LOT = {
  cruiser: { pos: [6.2, 0, 3.2] as V3, heading: Math.PI / 2 },          // car +x -> world +z (nose to the street); use rotation.y = -heading + PI/2... see placeCar
  cruiserIn: [[6.0, 0, 13.6], [6.4, 0, 9.5], [6.3, 0, 5.0], [6.2, 0, 3.2]] as V3[],   // the way in from the street (#14), last point = idle spot
  crouch: [-2.2, 0, 0.95] as V3,                                        // Dale crouched on the street side of the hedge, peeking over at the lot
  cat: { car: 2, local: [1.25, 0, 0.05] as V3 },                        // the cat sits on row-A car #2's hood (car-local; y is found on the hood)
  hedge: { z: 0, x0: -16, x1: 3 },
  garage: [2, 0, 20.5] as V3,
};

// ---------------------------------------------------------------- small helpers
const MM = (c: string, rough = 0.8, metal = 0, env = 0.6) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, envMapIntensity: env }); m.userData.noInk = true; return m; };
const add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; o.userData.noInk = true; p.add(o); return o; };
function rnd(seed: number) { let s = (seed * 9301 + 49297) % 233280; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
/** Fresh snow on the up-facing parts of a material (by world normal): branches, hedge leaves, fence rails, roofs. */
function snowify(m: THREE.Material, amount = 1, lo = 0.25, hi = 0.65) {
  const mt = m.clone() as THREE.MeshStandardMaterial; mt.userData.noInk = true;
  mt.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
    { vec3 wN = inverseTransformDirection(normal, viewMatrix); float sn = smoothstep(${lo.toFixed(2)}, ${hi.toFixed(2)}, wN.y) * ${amount.toFixed(2)};
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.99), sn); roughnessFactor = mix(roughnessFactor, 0.75, sn); }`); };
  mt.customProgramCacheKey = () => `snowify${amount}${lo}${hi}`; return mt;
}
function snowifyTree(o: THREE.Object3D, amount = 1, lo = 0.25, hi = 0.65) { const cache = new Map<THREE.Material, THREE.Material>();
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; const k = m.material as THREE.Material; let s = cache.get(k); if (!s) { s = snowify(k, amount, lo, hi); cache.set(k, s); } m.material = s; }); }
/** lumpy plowed snow pile (ellipse rx x rz, height h), grey grimy foot, packed top */
function snowPile(rx: number, rz: number, h: number, seed: number, mat: THREE.Material) {
  const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position as THREE.BufferAttribute, r = rnd(seed), ph = [r() * 6, r() * 6, r() * 6], col: number[] = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const n = 1 + 0.16 * Math.sin(a * 3 + ph[0]) + 0.09 * Math.sin(a * 7 + ph[1]) + 0.05 * Math.sin(a * 13 + y * 6 + ph[2]);
    const yy = Math.pow(y, 0.85) * (1 + 0.12 * Math.sin(a * 5 + ph[1])); p.setXYZ(i, x * rx * n, yy * h, z * rz * n);
    const dirt = Math.max(0, 1 - yy * 3.2); col.push(1 - 0.42 * dirt, 1 - 0.44 * dirt, 1 - 0.46 * dirt); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; o.userData.noInk = true; return o;
}
/** a long low snow berm along x (length L, width w, height h) */
function berm(L: number, w: number, h: number, seed: number, mat: THREE.Material) {
  const g = new THREE.PlaneGeometry(L, w, Math.ceil(L * 3), 10); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute, r = rnd(seed), a = r() * 6, col: number[] = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) / (w / 2), end = Math.min(1, (L / 2 - Math.abs(x)) / 0.8);
    const n = 1 + 0.25 * Math.sin(x * 0.9 + a) + 0.12 * Math.sin(x * 2.7 + z * 2 + a * 2); const y = Math.max(0, 1 - z * z) ** 0.8 * h * n * Math.max(0, end) - 0.02;
    p.setY(i, y); col.push(...(y < 0.12 ? [0.7, 0.68, 0.66] : [1, 1, 1])); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; o.userData.noInk = true; return o;
}

// ---------------------------------------------------------------- painted ground layers
const W = 36, D = 28, X0 = -18, Z0 = -22;          // lot extent
const PX = 1600 / W;                                // px per metre on the lot canvases (2.25 cm per px)
const lx = (x: number) => (x - X0) * PX, lz = (z: number) => (z - Z0) * PX;
type Stall = { x: number; z: number; face: number; car?: boolean };
const ROWA: Stall[] = [], ROWB: Stall[] = [];
for (let i = 0; i < 11; i++) { const x = -15.5 + i * 2.75; ROWA.push({ x, z: -4.6, face: 1 }); ROWB.push({ x, z: -15.8, face: -1 }); }
/** the asphalt overlay: faded stall lines, arrows, cracks, patch repairs, oil stains (rgb multiplies the asphalt, white paint drawn on top) */
const lotPaintTex = () => ctex("lot_paint", 1600, Math.round(D * PX), (g) => {
  const H = Math.round(D * PX), r = rnd(11); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1600, H);
  for (let i = 0; i < 26; i++) { const x = r() * 1600, y = r() * H, w = 60 + r() * 200, h = 40 + r() * 160; g.fillStyle = `rgba(${r() < 0.5 ? "60,60,64" : "150,150,150"},0.35)`; g.fillRect(x, y, w, h); }   // patch repairs
  g.strokeStyle = "rgba(20,20,22,0.85)"; g.lineCap = "round";
  for (let i = 0; i < 70; i++) { let x = r() * 1600, y = r() * H; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); }   // cracks
  for (let i = 0; i < 30; i++) { const x = r() * 1600, y = r() * H, rr = 18 + r() * 40, gr = g.createRadialGradient(x, y, 2, x, y, rr); gr.addColorStop(0, "rgba(15,14,12,0.6)"); gr.addColorStop(1, "rgba(15,14,12,0)"); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }   // oil
  const paint = (x0: number, z0: number, x1: number, z1: number) => { g.strokeStyle = "rgba(242,238,222,0.85)"; g.lineWidth = 0.11 * PX; g.setLineDash([]); g.beginPath(); g.moveTo(lx(x0), lz(z0)); g.lineTo(lx(x1), lz(z1)); g.stroke(); };
  for (const row of [ROWA, ROWB]) for (let i = 0; i <= row.length; i++) { const x = -15.5 - 1.375 + i * 2.75, z = row[0].z; paint(x, z - 2.6, x, z + 2.6); }
  for (let i = 0; i <= 7; i++) { const x = -15.5 - 1.375 + i * 2.75; paint(x, 0.8, x, 6.0); }   // front row stalls (west of the entrance)
  for (const x of [9.4, 12.15, 14.9, 17.65]) paint(x, 0.8, x, 6.0);
  for (const row of [ROWA, ROWB]) { const zh = row[0].z + row[0].face * 2.6; paint(-15.5 - 1.375, zh, -15.5 - 1.375 + row.length * 2.75, zh); }   // the head line along each row
  { const s = ROWA[3], blue = "rgba(40,92,190,0.9)"; g.strokeStyle = blue; g.lineWidth = 0.11 * PX; g.strokeRect(lx(s.x - 1.32), lz(s.z - 2.55), 2.64 * PX, 5.1 * PX);
    const cx = lx(s.x), cy = lz(s.z + 0.6), u = 0.36 * PX; g.fillStyle = blue; g.fillRect(cx - 1.4 * u, cy - 1.6 * u, 2.8 * u, 3.2 * u);   // blue square, white wheelchair figure
    g.strokeStyle = "rgba(242,238,222,0.92)"; g.fillStyle = "rgba(242,238,222,0.92)"; g.lineWidth = 0.18 * u; g.beginPath(); g.arc(cx - 0.1 * u, cy + 0.45 * u, 0.75 * u, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx + 0.15 * u, cy - 1.0 * u, 0.22 * u, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(cx + 0.1 * u, cy - 0.7 * u); g.lineTo(cx, cy + 0.2 * u); g.lineTo(cx + 0.8 * u, cy + 0.2 * u); g.lineTo(cx + 1.0 * u, cy + 1.0 * u); g.stroke(); }
  g.fillStyle = "rgba(242,238,222,0.7)"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${Math.round(0.5 * PX)}px sans-serif`;
  [ROWA, ROWB].forEach((row, ri) => row.forEach((s, i) => { if (ri === 0 && i === 3) return; g.save(); g.translate(lx(s.x), lz(s.z + s.face * 2.0)); if (s.face < 0) g.rotate(Math.PI); g.fillText(String(ri * 11 + i + 1), 0, 0); g.restore(); }));
  g.strokeStyle = "rgba(214,176,52,0.8)"; g.lineWidth = 0.12 * PX; for (let k = 0; k < 9; k++) { const x0 = 9.5 + k * 0.9; g.beginPath(); g.moveTo(lx(x0), lz(-6.8)); g.lineTo(lx(x0 + 0.9), lz(-7.4)); g.stroke(); }   // yellow no-parking hatch by the entrance
  // directional arrows in the aisle
  for (const [x, dir] of [[-6, 1], [8, -1]] as [number, number][]) { g.fillStyle = "rgba(242,238,222,0.75)"; const cx = lx(x), cy = lz(-10.3), s = PX; g.beginPath();
    g.moveTo(cx + dir * 1.6 * s, cy); g.lineTo(cx + dir * 0.6 * s, cy - 0.55 * s); g.lineTo(cx + dir * 0.6 * s, cy - 0.2 * s); g.lineTo(cx - dir * 1.4 * s, cy - 0.2 * s); g.lineTo(cx - dir * 1.4 * s, cy + 0.2 * s); g.lineTo(cx + dir * 0.6 * s, cy + 0.2 * s); g.lineTo(cx + dir * 0.6 * s, cy + 0.55 * s); g.closePath(); g.fill(); }
  // wear: knock the paint back with asphalt-coloured speckle so it reads old and faded
  for (let i = 0; i < 900; i++) { const x = r() * 1600, y = r() * H, rr = 8 + r() * 26, gr = g.createRadialGradient(x, y, 1, x, y, rr); gr.addColorStop(0, `rgba(118,118,120,${0.35 + r() * 0.3})`); gr.addColorStop(1, "rgba(118,118,120,0)"); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }   // wear: soft scuffed patches (no speckle)
});
/** the snow layer: alpha = snow cover (packed in the aisles, bare in the wheel tracks, deep in the stalls and margins),
 *  rgb = tint (grey slush in the tracks, compressed footprints, grit + road salt specks) */
const lotSnowTex = () => ctex("lot_snow", 1600, Math.round(D * PX), (g) => {
  const H = Math.round(D * PX), r = rnd(23);
  g.fillStyle = "rgba(255,255,255,0.97)"; g.fillRect(0, 0, 1600, H);
  const band = (z0: number, z1: number, a: number, tint = "236,238,242") => { g.fillStyle = `rgba(${tint},${a})`; g.globalCompositeOperation = "copy"; g.fillRect(0, lz(z0), 1600, lz(z1) - lz(z0)); g.globalCompositeOperation = "source-over"; };
  for (const [z0, z1] of [[-7.4, -1.9], [-18.5, -12.6], [0.8, 6.0]] as [number, number][]) { g.globalCompositeOperation = "copy"; g.fillStyle = "rgba(240,243,248,0.3)"; g.fillRect(lx(-17.0), lz(z0), lx(17.0) - lx(-17.0), lz(z1) - lz(z0)); g.globalCompositeOperation = "source-over"; }
  for (let i = 0; i < 900; i++) { const x = lx(-17 + r() * 34), y = lz(-18.5 + r() * 24.5), rr = 6 + r() * 30, gr = g.createRadialGradient(x, y, 1, x, y, rr); gr.addColorStop(0, `rgba(246,248,252,${0.25 * r()})`); gr.addColorStop(1, "rgba(246,248,252,0)"); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }   // wind-blown dusting
  // plowed aisle (packed, thin) and the entrance
  g.save(); band(-12.6, -7.4, 0.8, "222,228,238"); g.restore();
  g.globalCompositeOperation = "copy"; g.fillStyle = "rgba(222,228,238,0.8)"; g.fillRect(lx(3), lz(-12.6), lx(9) - lx(3), lz(6.5) - lz(-12.6)); g.globalCompositeOperation = "source-over";
  // under each parked car the ground stayed bare (the car sheltered it overnight)
  // tyre tracks: pairs of ragged grey ribbons (track 1.6 m, tyre 0.22 m)
  const track = (pts: [number, number][], a = 0.85) => { for (const off of [-0.8, 0.8]) { g.strokeStyle = `rgba(92,94,98,${a})`; g.lineWidth = 0.22 * PX; g.lineJoin = g.lineCap = "round";
      g.beginPath(); pts.forEach(([x, z], i) => { const [nx, nz] = i < pts.length - 1 ? [pts[i + 1][1] - z, -(pts[i + 1][0] - x)] : [pts[i][1] - pts[i - 1][1], -(pts[i][0] - pts[i - 1][0])]; const l = Math.hypot(nx, nz) || 1; const X = lx(x + (nx / l) * off) + (r() - 0.5) * 3, Y = lz(z + (nz / l) * off) + (r() - 0.5) * 3; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); } };
  track([[6, 6.4], [6.3, 4.5], [6.2, 1.8]], 0.9);                       // the cruiser rolled in from the street (its nose ends at the stall)
  track([[18, -10], [10, -10.2], [0, -9.9], [-10, -10.1], [-18, -10]], 0.7);
  track([[18, -9.0], [6, -9.3], [3, -7], [2.5, 0], [3.5, 6.5]], 0.6);
  for (const s of [...ROWA, ...ROWB]) if (r() < 0.65) { const dz = s.face > 0 ? 1 : -1; track([[s.x + 1.5, -10 + (s.face > 0 ? 1 : -1)], [s.x + 0.4, s.z - dz * 2.2], [s.x, s.z + dz * 0.5]], 0.45); }
  // footprints: oval boot prints alternating left/right along walking paths (compressed grey snow)
  const steps = (pts: [number, number][], sl = 0.72) => { let side = 1; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / sl), ang = Math.atan2(bz - az, bx - ax);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = ax + (bx - ax) * t - Math.sin(ang) * 0.11 * side, z = az + (bz - az) * t + Math.cos(ang) * 0.11 * side; g.save(); g.translate(lx(x), lz(z)); g.rotate(ang + (r() - 0.5) * 0.25);
        g.fillStyle = "rgba(150,156,166,0.95)"; g.beginPath(); g.ellipse(0, 0, 0.14 * PX, 0.055 * PX, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = "rgba(120,126,138,0.9)"; g.beginPath(); g.ellipse(-0.12 * PX, 0, 0.05 * PX, 0.045 * PX, 0, 0, Math.PI * 2); g.fill(); g.restore(); side = -side; } } };
  steps([[5.2, 3.6], [3.4, 2.4], [0.2, 1.4], [-2.2, 0.95]]);            // Dale: cruiser door -> his spot behind the hedge
  steps([[-2.2, 0.95], [1.0, 1.8], [4.8, 3.0]]);                         // ... and back (#15)
  steps([[-9.6, -5.5], [-9, -8], [-6, -12], [-4, -16]]); steps([[11, -16], [12.5, -11], [13, -7.5], [16, 1], [17, 6.4]]); steps([[-14, -16], [-14.6, -11], [-17.3, 6.5]]);
  // grit and road salt specks in the aisle and the entrance
  for (let i = 0; i < 1500; i++) { const x = r() * 1600, y = lz(-12.6) + r() * (lz(6.5) - lz(-12.6)); const inEnt = x > lx(3) && x < lx(9); if (!inEnt && (y > lz(-7.4) || y < lz(-12.6))) continue;
    g.fillStyle = r() < 0.5 ? "rgba(70,62,55,0.8)" : "rgba(250,250,255,0.9)"; g.fillRect(x, y, 2, 2); }
  // drift noise: soft variation in cover depth
  for (let i = 0; i < 260; i++) { const x = r() * 1600, y = r() * H, rr = 20 + r() * 90, gr = g.createRadialGradient(x, y, 1, x, y, rr); gr.addColorStop(0, `rgba(255,255,255,${0.15 * r()})`); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
});
/** frost on car glass: dense feathery crystals, brighter at the edges */
const frostTex = () => ctex("lot_frost", 512, 512, (g) => {
  const r = rnd(5); g.fillStyle = "rgba(230,238,246,0.78)"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineCap = "round";
  const fern = (x: number, y: number, a: number, L: number, d: number) => { if (d > 4 || L < 4) return; const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; g.lineWidth = Math.max(0.6, 2.2 - d * 0.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    for (let k = 1; k < 4; k++) { const t = k / 4, px = x + (x2 - x) * t, py = y + (y2 - y) * t; fern(px, py, a + 0.9, L * 0.38, d + 1); fern(px, py, a - 0.9, L * 0.38, d + 1); } };
  for (let i = 0; i < 46; i++) fern(r() * 512, r() * 512, r() * Math.PI * 2, 40 + r() * 70, 0);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.35})`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
});
const iconTex = () => ctex("lot_icon", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256); const cx = 128, cy = 132, A = "#ffb21a"; g.strokeStyle = A; g.fillStyle = A; g.lineWidth = 15; g.lineCap = "round";
  g.beginPath(); g.arc(cx, cy - 6, 74, Math.PI * 0.78, Math.PI * 2.22); g.stroke(); g.beginPath(); g.moveTo(cx - 78, cy + 56); g.lineTo(cx + 78, cy + 56); g.stroke();
  g.fillRect(cx - 9, cy - 52, 18, 62); g.beginPath(); g.arc(cx, cy + 32, 11, 0, Math.PI * 2); g.fill();
});
const glowTex = () => ctex("lot_glow", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const puffTex = () => ctex("lot_puff", 128, 128, (g) => { const r = rnd(3); g.clearRect(0, 0, 128, 128); for (let i = 0; i < 18; i++) { const x = 34 + r() * 60, y = 34 + r() * 60, rr = 14 + r() * 26, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, "rgba(255,255,255,0.32)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } });
const signTex = () => ctex("lot_streetsign", 1024, 160, (g) => {
  g.fillStyle = "#1e6b3c"; g.fillRect(0, 0, 1024, 160); g.strokeStyle = "#f4f4ee"; g.lineWidth = 8; g.strokeRect(8, 8, 1008, 144);
  g.fillStyle = "#f4f4ee"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "THEGEOCIST LANE", 512, 84, 104, 940, LAT, "800");
});
const sign2Tex = () => ctex("lot_streetsign2", 1024, 160, (g) => {
  g.fillStyle = "#1e6b3c"; g.fillRect(0, 0, 1024, 160); g.strokeStyle = "#f4f4ee"; g.lineWidth = 8; g.strokeRect(8, 8, 1008, 144);
  g.fillStyle = "#f4f4ee"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "MAIN ST", 512, 84, 104, 940, LAT, "800");
});
const lotSignTex = () => ctex("lot_lotsign", 512, 640, (g) => {
  g.fillStyle = "#f4f2ea"; g.fillRect(0, 0, 512, 640); g.fillStyle = "#1c3c74"; g.fillRect(0, 0, 512, 260); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 220px ${LAT}`; g.fillText("P", 256, 136); g.fillStyle = "#1c3c74"; fit(g, "PUBLIC PARKING", 256, 320, 52, 460, LAT, "900");
  g.fillStyle = "#333"; fit(g, "SNOW ROUTE", 256, 410, 44, 440, LAT, "800"); fit(g, "NO PARKING 2-6 AM", 256, 480, 40, 440, LAT, "800"); g.fillStyle = "#b3141c"; fit(g, "TOW AWAY ZONE", 256, 560, 44, 440, LAT, "900");
});
const garageSignTex = () => ctex("lot_ronsign", 1536, 384, (g) => {
  g.fillStyle = "#b3141c"; g.fillRect(0, 0, 1536, 384); g.strokeStyle = "#fff"; g.lineWidth = 16; g.strokeRect(18, 18, 1500, 348);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "RON'S GARAGE", 768, 150, 190, 1380, LAT, "900"); fit(g, "ONLY ONE FOR 80 MILES", 768, 290, 84, 1300, LAT, "800");
});
const sidingTex = (base: string, seed: number) => ctex("lot_siding" + base, 512, 512, (g) => { const r = rnd(seed); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) { g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, y + 28, 512, 4); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, y, 512, 3); }
  for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(60,50,40,${r() * 0.06})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 30, 2); }
  for (let i = 0; i < 20; i++) { const x = r() * 512; const gr = g.createLinearGradient(0, 380, 0, 512); gr.addColorStop(0, "rgba(70,60,50,0)"); gr.addColorStop(1, "rgba(70,60,50,0.25)"); g.fillStyle = gr; g.fillRect(x, 380, 6 + r() * 20, 132); } });
const roomTex = (seed: number) => ctex("lot_room" + seed, 512, 384, (g) => {   // a lit room seen through a window: wall, lamp glow, curtains, furniture
  const r = rnd(seed * 3 + 1), warm = ["#f3d9a8", "#e9c79a", "#f1e0bc", "#dcc6a6"][seed % 4];
  g.fillStyle = warm; g.fillRect(0, 0, 512, 384); const lg = g.createRadialGradient(140 + r() * 240, 110, 10, 256, 140, 300); lg.addColorStop(0, "rgba(255,236,190,0.95)"); lg.addColorStop(1, "rgba(120,80,50,0.35)"); g.fillStyle = lg; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "rgba(90,60,40,0.75)"; g.fillRect(60 + r() * 200, 260, 220, 124);   // sofa / table
  g.fillStyle = "rgba(60,40,30,0.8)"; g.fillRect(380, 120, 70, 264);   // bookcase
  for (let k = 0; k < 4; k++) { g.fillStyle = ["#7a2f2f", "#2f4f7a", "#c9a24a", "#3d6b45"][k]; g.fillRect(386, 140 + k * 56, 58, 10); }
  g.fillStyle = "rgba(255,248,220,1)"; g.beginPath(); g.ellipse(120, 200, 22, 30, 0, 0, Math.PI * 2); g.fill();   // lamp shade
  const cur = ["#b9443a", "#e8e0cf", "#4d6b8a", "#c9b27a"][seed % 4]; g.fillStyle = cur; g.fillRect(0, 0, 70, 384); g.fillRect(442, 0, 70, 384);
});

// ---------------------------------------------------------------- procedural vegetation
/** a bare winter tree: recursive tapered branches (one merged geometry), snow on the upper sides via snowify */
function bareTree(seed: number, H = 7) {
  const r = rnd(seed), geos: THREE.BufferGeometry[] = [];
  const limb = (p: THREE.Vector3, dir: THREE.Vector3, L: number, rad: number, depth: number) => {
    const pts = [p.clone()]; let d = dir.clone(); const seg = 4;
    for (let k = 1; k <= seg; k++) { d = d.clone().add(new THREE.Vector3((r() - 0.5) * 0.35, (r() - 0.3) * 0.15, (r() - 0.5) * 0.35)).normalize(); pts.push(pts[k - 1].clone().addScaledVector(d, L / seg)); }
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, rad, depth < 2 ? 7 : 4, false), pa = tg.attributes.position as THREE.BufferAttribute;
    // taper the tube toward its tip
    for (let i = 0; i < pa.count; i++) { const seg2 = Math.floor(i / ((depth < 2 ? 7 : 4) + 1)) / 6, c = new THREE.CatmullRomCurve3(pts).getPoint(seg2); const v = new THREE.Vector3().fromBufferAttribute(pa, i).sub(c).multiplyScalar(1 - 0.6 * seg2).add(c); pa.setXYZ(i, v.x, v.y, v.z); }
    tg.deleteAttribute("uv"); geos.push(tg);
    if (depth >= 4) return;
    const n = depth === 0 ? 5 : 3; for (let i = 0; i < n; i++) { const t = depth === 0 ? 0.45 + 0.5 * (i / n) : 0.4 + 0.55 * r(), at = new THREE.CatmullRomCurve3(pts).getPoint(t);
      const nd = d.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), r() * Math.PI * 2).add(new THREE.Vector3((r() - 0.5), 0.3 + r() * 0.7, (r() - 0.5))).normalize();
      limb(at, nd, L * (0.5 + r() * 0.2), rad * 0.55, depth + 1); }
  };
  limb(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(0, 1, 0), H * 0.55, H * 0.025, 0);
  const g = geos.length > 1 ? (mergeG(geos)) : geos[0]; return g;
}
function mergeG(list: THREE.BufferGeometry[]) {
  // tiny local merge (all non-indexed position/normal)
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g)); let n = 0; for (const p of parts) n += p.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  for (const p of parts) { P.set(p.attributes.position.array as Float32Array, o * 3); N.set(p.attributes.normal.array as Float32Array, o * 3); o += p.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); return g;
}
/** a snow-laden spruce: stacked drooping tiers of jagged needle skirts + a trunk; snow on the tier tops (vertex colour) */
function spruce(seed: number, H = 8) {
  const r = rnd(seed), geos: THREE.BufferGeometry[] = [], tiers = 9;
  for (let k = 0; k < tiers; k++) { const t = k / tiers, y0 = H * (0.12 + 0.8 * t), R = H * 0.28 * (1 - t * 0.92) + 0.15, h = H * 0.17;
    const g = new THREE.ConeGeometry(R, h, 18, 3, true), p = g.attributes.position as THREE.BufferAttribute, col: number[] = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), rim = (h / 2 - y) / h, jag = 1 + 0.18 * Math.sin(a * 9 + k * 2.3 + r()) * rim;
      p.setXYZ(i, x * jag, y - rim * rim * h * 0.25 * (1 + 0.3 * Math.sin(a * 5 + k)), z * jag); const sn = rim < 0.55 ? 1 : 0.15; col.push(0.11 + 0.8 * sn, 0.2 + 0.73 * sn, 0.14 + 0.83 * sn); }
    g.translate(0, y0, 0); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.deleteAttribute("uv"); g.computeVertexNormals(); geos.push(g); }
  const tr = new THREE.CylinderGeometry(H * 0.012, H * 0.03, H * 0.3, 8); tr.translate(0, H * 0.15, 0); tr.deleteAttribute("uv"); const tc: number[] = []; for (let i = 0; i < tr.attributes.position.count; i++) tc.push(0.24, 0.17, 0.12); tr.setAttribute("color", new THREE.Float32BufferAttribute(tc, 3)); geos.push(tr);
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g)); let n = 0; for (const p of parts) n += p.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const p of parts) { P.set(p.attributes.position.array as Float32Array, o * 3); N.set(p.attributes.normal.array as Float32Array, o * 3); C.set(p.attributes.color.array as Float32Array, o * 3); o += p.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("color", new THREE.BufferAttribute(C, 3)); return g;
}

// ---------------------------------------------------------------- buildings
type Lit = { glow: THREE.MeshBasicMaterial[] };
/** a modelled window: frame, sill with snow, lintel, mullions, clear glass with a reflection, and a lit room behind it */
function windowUnit(p: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, seed: number, lit: Lit, trim: THREE.Material, snowM: THREE.Material, facing = 1) {
  const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = facing > 0 ? 0 : Math.PI; p.add(G);
  const room = new THREE.MeshBasicMaterial({ map: roomTex(seed), color: new THREE.Color(1, 1, 1) }); lit.glow.push(room);
  add(G, new THREE.PlaneGeometry(w, h), room, 0, 0, -0.28, false);                                       // the room (0.28 m deep reveal)
  for (const s of [-1, 1]) add(G, new THREE.BoxGeometry(0.02, h, 0.28), MM("#6b5a48", 0.9), s * w / 2, 0, -0.14, false);   // reveal sides
  add(G, new THREE.BoxGeometry(w, 0.02, 0.28), MM("#6b5a48", 0.9), 0, h / 2, -0.14, false);
  const glass = new THREE.MeshPhysicalMaterial({ color: "#c9d6e0", roughness: 0.04, transparent: true, opacity: 0.16, envMapIntensity: 1.8, clearcoat: 1, depthWrite: false }); glass.userData.noInk = true;
  const gm = add(G, new THREE.PlaneGeometry(w, h), glass, 0, 0, -0.06, false); gm.renderOrder = 3;
  const f = 0.06; for (const [fx, fy, fw, fh] of [[0, h / 2, w + f, f], [0, -h / 2, w + f, f], [-w / 2, 0, f, h], [w / 2, 0, f, h], [0, 0, 0.035, h], [0, h * 0.1, w, 0.035]] as number[][]) add(G, new THREE.BoxGeometry(fw, fh, 0.07), trim, fx, fy, -0.04, false);
  add(G, new THREE.BoxGeometry(w + 0.16, 0.05, 0.14), trim, 0, -h / 2 - 0.05, 0.03); add(G, new THREE.BoxGeometry(w + 0.12, 0.03, 0.1), snowM, 0, -h / 2 - 0.01, 0.04, false);   // sill + snow
  add(G, new THREE.BoxGeometry(w + 0.2, 0.09, 0.06), trim, 0, h / 2 + 0.07, 0.01);
}
/** a gable house: sided walls, slate roof with a snow blanket, chimney, porch with light, windows (lit), door, gutters */
function house(seed: number, w: number, d: number, h: number, base: string, lit: Lit, snowM: THREE.Material) {
  const G = new THREE.Group(), r = rnd(seed), wall = new THREE.MeshStandardMaterial({ map: sidingTex(base, seed), roughness: 0.85 }); wall.map!.repeat.set(w / 3, h / 3); wall.userData.noInk = true;
  const trim = MM("#f1eee6", 0.6);
  add(G, new THREE.BoxGeometry(w, h, d), wall, 0, h / 2, 0);
  // gable ends + roof
  const pitch = 0.62, rh = (d / 2) * Math.tan(pitch), sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, rh); sh.closePath();
  const gable = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); gable.rotateY(Math.PI / 2); gable.translate(-w / 2, h, 0); add(G, gable, wall, 0, 0, 0);
  const slope = Math.hypot(d / 2 + 0.35, rh + 0.25), roofM = phMat("roof_slates_02", 1.2, { rx: (w + 0.6) / 1.2, ry: slope / 1.2, bright: 0.9 });
  for (const s of [-1, 1]) { const rf = add(G, new THREE.BoxGeometry(w + 0.6, 0.08, slope), roofM, 0, h + rh / 2 - 0.08, s * (d / 4 + 0.08)); rf.rotation.x = s * pitch;
    const sn = add(G, new THREE.BoxGeometry(w + 0.5, 0.14, slope * 0.96), snowM, 0, h + rh / 2 + 0.02, s * (d / 4 + 0.06)); sn.rotation.x = s * pitch; }
  // chimney with a snow cap
  const cx = (r() - 0.5) * w * 0.5; add(G, new THREE.BoxGeometry(0.6, rh + 1.2, 0.6), phMat("red_brick_03", 1.2), cx, h + (rh + 1.2) / 2, -d * 0.12); add(G, new THREE.BoxGeometry(0.66, 0.1, 0.66), snowM, cx, h + rh + 1.25, -d * 0.12, false); G.userData.chim = new THREE.Vector3(cx, h + rh + 1.4, -d * 0.12);
  // front: door, porch roof, porch light, windows; gutters + downpipes
  const front = d / 2 + 0.005; add(G, new THREE.BoxGeometry(0.95, 2.05, 0.06), MM(["#7a2a24", "#24405e", "#2f4a35", "#3a3a3a"][seed % 4], 0.5), w * 0.18, 1.02, front);
  add(G, new THREE.SphereGeometry(0.03, 8, 6), MM("#c8a24a", 0.3, 1), w * 0.18 + 0.34, 1.0, front + 0.05, false);
  const porch = add(G, new THREE.BoxGeometry(1.8, 0.08, 1.2), MM("#e9e4d8", 0.7), w * 0.18, 2.45, front + 0.55); porch.rotation.x = 0.12; add(G, new THREE.BoxGeometry(1.7, 0.1, 1.1), snowM, w * 0.18, 2.53, front + 0.55, false).rotation.x = 0.12;
  for (const s of [-1, 1]) add(G, new THREE.CylinderGeometry(0.05, 0.05, 2.4, 10), trim, w * 0.18 + s * 0.8, 1.2, front + 1.05);
  const pl = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd9a0").multiplyScalar(2.2) }); lit.glow.push(pl); add(G, new THREE.SphereGeometry(0.07, 12, 8), pl, w * 0.18 - 0.65, 2.05, front + 0.08, false);
  windowUnit(G, -w * 0.25, 1.45, front, 1.2, 1.3, seed, lit, trim, snowM); if (h > 4.5) { windowUnit(G, -w * 0.25, 4.1, front, 1.0, 1.1, seed + 1, lit, trim, snowM); windowUnit(G, w * 0.2, 4.1, front, 1.0, 1.1, seed + 2, lit, trim, snowM); }
  for (const s of [-1, 1]) { const gt = new THREE.CylinderGeometry(0.06, 0.06, w + 0.6, 8); gt.rotateZ(Math.PI / 2); add(G, gt, MM("#d9d9d4", 0.4, 0.6), 0, h + 0.02, s * (d / 2 + 0.3)); add(G, new THREE.CylinderGeometry(0.04, 0.04, h, 8), MM("#d9d9d4", 0.4, 0.6), s * (w / 2 + 0.2), h / 2, d / 2 + 0.25); }
  // snow drifted against the walls
  const drift = berm(w + 0.4, 1.2, 0.35, seed, snowM); drift.position.set(0, 0, front + 0.35); G.add(drift);
  return G;
}
/** Ron's garage seen from the lot across the street: brick front, two closed roll-up doors, the lit sign, office window, parapet */
function garageFacade(lit: Lit, snowM: THREE.Material) {
  const G = new THREE.Group(), GW = 19, GH = 7.3, brick = phMat("red_brick_03", 1.6, { nscale: 1.2 }), trim = MM("#e9e4d8", 0.6);
  const wb = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => add(G, new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z);
  wb(GW, GH, 10, brick, 0, 0, 5.2);                         // the block (front face at z = 0.2)
  // grime streaks + salt line along the base
  const grime = new THREE.MeshBasicMaterial({ map: ctex("lot_grime", 512, 128, (g) => { g.clearRect(0, 0, 512, 128); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(40,34,30,0)"); gr.addColorStop(1, "rgba(40,34,30,0.55)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 128); g.fillStyle = "rgba(240,240,235,0.35)"; for (let i = 0; i < 300; i++) g.fillRect(Math.random() * 512, 100 + Math.random() * 28, 3, 2); }), transparent: true, depthWrite: false });
  const gp = add(G, new THREE.PlaneGeometry(GW, 0.9), grime, 0, 0.45, 0.205, false); gp.rotation.y = Math.PI;
  const shutter = phMat("painted_metal_shutter", 1, { rx: 2, ry: 1.6, bright: 1.2, rough: 0.5, env: 0.8 });
  for (const bx of [-4.3, 4.3]) { const s = add(G, new THREE.PlaneGeometry(6.9, 4.4), shutter, bx, 2.2, 0.15, false); s.rotation.y = Math.PI;
    add(G, new THREE.BoxGeometry(7.2, 0.35, 0.3), MM("#b9bec4", 0.4, 0.7), bx, 4.6, 0.05); for (const s2 of [-1, 1]) add(G, new THREE.BoxGeometry(0.1, 4.6, 0.12), MM("#9aa0a7", 0.35, 0.7), bx + s2 * 3.5, 2.3, 0.1); }
  for (const px of [-8.6, 0, 8.6]) add(G, new THREE.BoxGeometry(px ? 1.8 : 1.6, 0.5, 0.7), MM("#a9a7a2", 0.9), px, 0.25, 0.1);
  wb(GW + 0.6, 0.3, 0.9, trim, 0, GH - 0.15, 0.3);
  wb(GW + 0.4, 0.5, 0.3, brick, 0, GH + 0.15, 0.3); add(G, new THREE.BoxGeometry(GW + 0.4, 0.14, 0.4), snowM, 0, GH + 0.72, 0.3, false);   // parapet + snow
  // the sign with two goose-neck lamps
  const signM = new THREE.MeshStandardMaterial({ map: garageSignTex(), roughness: 0.5, emissive: new THREE.Color("#ffffff"), emissiveMap: garageSignTex(), emissiveIntensity: 0.35 });
  add(G, new THREE.BoxGeometry(8.1, 1.98, 0.1), MM("#d9dce0", 0.35, 0.6), 0, 6.02, 0.12); const sg = add(G, new THREE.PlaneGeometry(8, 1.9), signM, 0, 6.02, 0.06, false); sg.rotation.y = Math.PI; G.userData.signM = signM;
  for (const s of [-2.6, 2.6]) { add(G, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s, 7.1, 0.1), new THREE.Vector3(s, 7.5, -0.4), new THREE.Vector3(s, 7.35, -0.8)]), 10, 0.03, 8), MM("#2b2e33", 0.4, 0.6), 0, 0, 0);
    const shade = add(G, new THREE.ConeGeometry(0.2, 0.18, 18, 1, true), MM("#2b2e33", 0.4, 0.6), s, 7.28, -0.82); shade.rotation.x = Math.PI * 0.85;
    const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe2b0").multiplyScalar(3) }); lit.glow.push(bulb); add(G, new THREE.SphereGeometry(0.07, 10, 8), bulb, s, 7.22, -0.8, false); }
  // office door + window beside bay 2, wall lamps over the bays, gutter + downpipes, bay numbers
  windowUnit(G, 8.4 - 0.2, 5.0, 0.2, 1.3, 1.0, 7, lit, trim, snowM, -1);
  for (const bx of [-4.3, 4.3]) { add(G, new THREE.BoxGeometry(0.25, 0.12, 0.25), MM("#2b2e33", 0.4, 0.6), bx, 4.98, -0.05); const wl = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe7c2").multiplyScalar(2.4) }); lit.glow.push(wl); add(G, new THREE.CylinderGeometry(0.12, 0.16, 0.1, 16), wl, bx, 4.88, -0.12, false); }
  for (const s of [-1, 1]) add(G, new THREE.CylinderGeometry(0.05, 0.05, GH, 8), MM("#8a8f95", 0.4, 0.6), s * 9.4, GH / 2, 0.05);
  // the boat on its trailer, parked beside the garage under a tarp of snow (the motif from #10-#11)
  return G;
}

// ---------------------------------------------------------------- light rigs
/** an 8 m tapered steel parking-lot pole on a concrete base with anchor bolts, two shoebox luminaires, sodium lenses */
function sodiumPole(p: THREE.Object3D, x: number, z: number, lens: THREE.MeshBasicMaterial[]) {
  const G = new THREE.Group(); G.position.set(x, 0, z); p.add(G); const steel = MM("#6f747a", 0.45, 0.8), conc = phMat("concrete_floor_painted", 1, { bright: 0.9 });
  add(G, new THREE.CylinderGeometry(0.34, 0.38, 0.75, 24), conc, 0, 0.37, 0); add(G, new THREE.CylinderGeometry(0.3, 0.3, 0.03, 20), steel, 0, 0.76, 0);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; add(G, new THREE.CylinderGeometry(0.02, 0.02, 0.08, 8), steel, Math.cos(a) * 0.22, 0.8, Math.sin(a) * 0.22); }
  add(G, new THREE.CylinderGeometry(0.06, 0.11, 7.3, 16), steel, 0, 0.75 + 3.65, 0);
  const heads: THREE.Vector3[] = [];
  for (const s of [-1, 1]) { const arm = new THREE.CylinderGeometry(0.035, 0.035, 0.9, 10); arm.rotateZ(Math.PI / 2); add(G, arm, steel, s * 0.45, 7.95, 0);
    add(G, new THREE.BoxGeometry(0.75, 0.16, 0.5), MM("#3a3d42", 0.5, 0.6), s * 1.15, 7.92, 0);
    const lm = add(G, new THREE.PlaneGeometry(0.66, 0.42), lens[0], s * 1.15, 7.835, 0, false); lm.rotation.x = Math.PI / 2; heads.push(new THREE.Vector3(x + s * 1.15, 7.8, z)); }
  add(G, new THREE.BoxGeometry(2.4, 0.04, 0.5), MM("#f2f5fa", 0.8), 0, 8.02, 0, false);   // snow on the heads
  return heads;
}
/** a creosoted wooden utility pole with a crossarm, glass insulators, a transformer can and a flood light pair */
function utilityPole(p: THREE.Object3D, x: number, z: number, ry: number, flood: boolean, floodLens: THREE.MeshBasicMaterial) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; p.add(G);
  const wood = phMat("dark_wooden_planks", 1.2, { rx: 0.5, ry: 6, bright: 0.7 });
  add(G, new THREE.CylinderGeometry(0.13, 0.17, 10, 14), wood, 0, 5, 0); add(G, new THREE.BoxGeometry(2.4, 0.12, 0.12), wood, 0, 9.3, 0);
  for (const s of [-1.05, -0.45, 0.45, 1.05]) { add(G, new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6), MM("#777", 0.5, 0.8), s, 9.42, 0); add(G, new THREE.CylinderGeometry(0.04, 0.05, 0.12, 12), new THREE.MeshPhysicalMaterial({ color: "#7fb3a0", roughness: 0.1, transmission: 0, transparent: true, opacity: 0.85, clearcoat: 1 }), s, 9.52, 0); }
  add(G, new THREE.CylinderGeometry(0.28, 0.28, 0.85, 18), MM("#8d9399", 0.45, 0.6), 0.32, 7.9, 0); add(G, new THREE.CylinderGeometry(0.3, 0.3, 0.06, 18), MM("#f2f5fa", 0.8), 0.32, 8.36, 0, false);
  for (let k = 0; k < 9; k++) add(G, new THREE.BoxGeometry(0.06, 0.02, 0.2), MM("#888", 0.5, 0.8), 0, 1.0 + k * 0.45, 0.16 * (k % 2 ? 1 : -1), false);   // step bolts
  if (flood) for (const s of [-1, 1]) { const H = new THREE.Group(); H.position.set(s * 0.35, 6.3, 0.25); H.rotation.set(0.55, s * 0.25, 0); G.add(H);
    add(H, new THREE.BoxGeometry(0.42, 0.34, 0.14), MM("#2b2e33", 0.5, 0.5), 0, 0, 0); for (let k = 0; k < 6; k++) add(H, new THREE.BoxGeometry(0.42, 0.02, 0.06), MM("#2b2e33", 0.5, 0.5), 0, -0.15 + k * 0.06, -0.09, false);
    add(H, new THREE.PlaneGeometry(0.36, 0.28), floodLens, 0, 0, 0.071, false); add(H, new THREE.BoxGeometry(0.05, 0.05, 0.3), MM("#2b2e33", 0.5, 0.5), 0, 0.2, -0.12); }
  return G;
}
const sag = (a: THREE.Vector3, b: THREE.Vector3, s: number) => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -s * 4 * t * (1 - t), 0))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 5, false); };

// ---------------------------------------------------------------- sky + look per time of day
export type LotMode = "day" | "dusk" | "night" | "dawn";
const SKY: Record<Exclude<LotMode, "day">, { top: string; mid: string; hor: string; stars: number; moon: number; sun: string; sunI: number; el: number; hemiS: string; hemiG: string; hemiI: number; env: number; fog: string; fogN: number; fogF: number; lamps: number }> = {
  dusk: { top: "#2e3d74", mid: "#6a6f9e", hor: "#dcae92", stars: 0.15, moon: 0, sun: "#ffb886", sunI: 0.9, el: 4, hemiS: "#8a99d6", hemiG: "#5e5468", hemiI: 0.85, env: 0.55, fog: "#6f6a96", fogN: 30, fogF: 300, lamps: 1 },
  night: { top: "#16213f", mid: "#2b3d66", hor: "#56698f", stars: 1, moon: 1, sun: "#a9c4ff", sunI: 1.25, el: 38, hemiS: "#8396c0", hemiG: "#444c6e", hemiI: 1.45, env: 0.6, fog: "#3a4566", fogN: 16, fogF: 190, lamps: 1 },
  dawn: { top: "#4c74c0", mid: "#cfb2c0", hor: "#efc9a0", stars: 0, moon: 0, sun: "#ffd2a8", sunI: 3.0, el: 7, hemiS: "#d6e2f6", hemiG: "#a69fae", hemiI: 1.35, env: 0.62, fog: "#e6cfc2", fogN: 40, fogF: 380, lamps: 0.5 },
};
const SKY_FS = `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 sunD; uniform float stars; uniform float moon; uniform vec3 sunC; varying vec3 vD;
  float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main(){ vec3 d = normalize(vD); float y = d.y; vec3 c = mix(hor, mid, smoothstep(-0.02, 0.28, y)); c = mix(c, top, smoothstep(0.25, 0.9, y)); if (y < 0.0) c = hor * 0.9;
    float s = max(0.0, dot(d, normalize(sunD))); c += sunC * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.5) * (1.0 - moon);
    c += vec3(0.85, 0.9, 1.0) * smoothstep(0.99955, 0.9997, s) * moon * 1.3 + vec3(0.5, 0.6, 0.9) * pow(s, 80.0) * moon * 0.4;
    for (int i = 0; i < 2; i++) { float G = i == 0 ? 150.0 : 340.0; vec3 q = floor(d * G); vec3 f = fract(d * G) - 0.5; float r = length(f); float on = step(i == 0 ? 0.985 : 0.992, h(q + float(i) * 7.0));
      c += vec3(0.8, 0.9, 1.0) * on * stars * smoothstep(0.08, 0.35, y) * (1.0 - smoothstep(0.0, 0.34, r)) * (0.8 + 1.4 * h(q + 1.0)) * (i == 0 ? 1.7 : 1.0); }
    gl_FragColor = vec4(c, 1.0); }`;
/** an equirect environment for reflections: the sky gradient, the sodium glows on the horizon, dark snow below */
const envTex = (mode: Exclude<LotMode, "day">) => { const S = SKY[mode]; const t = ctex("lot_env" + mode, 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, S.top); gr.addColorStop(0.6, S.mid); gr.addColorStop(1, S.hor); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  const gg = g.createLinearGradient(0, 256, 0, 512); gg.addColorStop(0, S.hemiG); gg.addColorStop(1, "#0c0d12"); g.fillStyle = gg; g.fillRect(0, 256, 1024, 256);
  if (S.lamps > 0.5) for (let i = 0; i < 9; i++) { const x = 60 + i * 112, rr = 26 + (i % 3) * 8, l = g.createRadialGradient(x, 238, 1, x, 238, rr); l.addColorStop(0, "rgba(255,180,90,0.95)"); l.addColorStop(1, "rgba(255,160,80,0)"); g.fillStyle = l; g.fillRect(x - rr, 238 - rr, rr * 2, rr * 2); }
}); t.mapping = THREE.EquirectangularReflectionMapping; return t; };

export type LotFrame = {
  mode: LotMode;
  cruiser?: CruiserState & { pos?: V3; yaw?: number; steer?: number; roll?: number };   // yaw = car heading in world (rad, 0 = car +x along world +x)
  icons?: number;            // how many row-A/B dash icons are on (they light in a fixed order across the lot, see iconOrder)
  cat?: "open" | "blink" | "look";
  exhaust?: number;          // exhaust strength 0..1 (the idling cruiser)
  lampsOn?: number;          // street + lot lights 0..1 (default by mode)
};

// ---------------------------------------------------------------- the set
let lastCruiser: THREE.Group | null = null;
export const lotCruiser = () => lastCruiser;
type Built = { root: THREE.Group; update: (ctx: { t: number; shot: Shot; cam: THREE.PerspectiveCamera }, f: LotFrame) => void };
function build(root: THREE.Group): Built {
  const R = new THREE.Group(); root.add(R);
  const snowBase = tex("snow_02.jpg", 1, 1), snowN = tex("snow_02_n.jpg", 1, 1, false);
  const snowMat = (rep: number, tint = "#f3f6fb") => { const m = new THREE.MeshStandardMaterial({ map: snowBase.clone(), normalMap: snowN.clone(), color: tint, roughness: 0.9, envMapIntensity: 0.45 }); m.normalScale.set(0.3, 0.3); m.map!.repeat.set(rep, rep); m.normalMap!.repeat.set(rep, rep); m.map!.needsUpdate = m.normalMap!.needsUpdate = true; m.userData.noInk = true; return m; };
  const pileM = new THREE.MeshStandardMaterial({ map: tex("snow_02.jpg", 2, 2), normalMap: tex("snow_02_n.jpg", 2, 2, false), vertexColors: true, color: "#f2f5fa", roughness: 0.92, envMapIntensity: 0.45 }); pileM.userData.noInk = true;
  const capM = MM("#f2f5fa", 0.85, 0, 0.4);
  const lit: Lit = { glow: [] };
  // ---- ground: wide snow field, the lot (asphalt + paint + snow cover), sidewalks, kerbs, the street
  const field = add(R, new THREE.PlaneGeometry(700, 700), snowMat(140), 0, -0.01, -150, false); field.rotation.x = -Math.PI / 2;
  const asph = phMat("asphalt_02", 3.5, { rx: W / 3.5, ry: D / 3.5, bright: 0.72, rough: 0.9, env: 0.22, nscale: 0.5 });
  const paintT = lotPaintTex(); asph.onBeforeCompile = (sh) => { sh.uniforms.tPaint = { value: paintT };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLot;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvLot = uv;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D tPaint; varying vec2 vLot;").replace("#include <map_fragment>", "#include <map_fragment>\n{ vec4 pt = texture2D(tPaint, vec2(vLot.x, 1.0 - vLot.y)); diffuseColor.rgb = ((pt.r > 0.85 && pt.r - pt.b > 0.05) || (pt.b > 0.5 && pt.b - pt.r > 0.25)) ? pt.rgb * 0.95 : diffuseColor.rgb * pt.rgb; }"); };
  asph.customProgramCacheKey = () => "lotAsphalt";
  const lot = add(R, new THREE.PlaneGeometry(W, D), asph, 0, 0, Z0 + D / 2, false); lot.rotation.x = -Math.PI / 2;
  const snowCover = snowMat(18, "#eef2f8"); snowCover.transparent = true; snowCover.depthWrite = false; snowCover.polygonOffset = true; snowCover.polygonOffsetFactor = -2;
  const coverT = lotSnowTex(); snowCover.onBeforeCompile = (sh) => { sh.uniforms.tCover = { value: coverT };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLot;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvLot = uv;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D tCover; varying vec2 vLot;").replace("#include <map_fragment>", "#include <map_fragment>\n{ vec4 cv = texture2D(tCover, vec2(vLot.x, 1.0 - vLot.y)); diffuseColor.rgb *= cv.rgb; diffuseColor.a *= smoothstep(0.02, 0.5, cv.a) * (0.75 + 0.25 * cv.a); }"); };
  snowCover.customProgramCacheKey = () => "lotSnowCover";
  const cov = add(R, new THREE.PlaneGeometry(W, D), snowCover, 0, 0.006, Z0 + D / 2, false); cov.rotation.x = -Math.PI / 2; cov.renderOrder = 1;
  // ice patches (glossy black ice where meltwater refroze)
  const ice = new THREE.MeshPhysicalMaterial({ color: "#9aa7b2", roughness: 0.36, clearcoat: 0.25, clearcoatRoughness: 0.45, transparent: true, opacity: 0.4, envMapIntensity: 0.4, depthWrite: false }); ice.userData.noInk = true;
  for (const [x, z, sx, sz] of [[4.6, -9.6, 2.2, 1.2], [-7.5, -11.6, 1.4, 0.8], [7.8, 2.0, 1.0, 1.6], [13, -10.5, 1.6, 0.7]]) { const c = new THREE.CircleGeometry(1, 28); const p = c.attributes.position as THREE.BufferAttribute; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + 0.25 * Math.sin(a * 3 + x) + 0.1 * Math.sin(a * 7); p.setXY(i, p.getX(i) * k, p.getY(i) * k); }
    const m = add(R, c, ice, x, 0.011, z, false); m.rotation.x = -Math.PI / 2; m.scale.set(sx, sz, 1); m.renderOrder = 2; }
  { const concM = phMat("concrete_floor_painted", 1, { bright: 0.85, rough: 0.92 }), capS = MM("#f2f5fa", 0.9), ylw = MM("#c9a43a", 0.8);
    for (const s of [...ROWA, ...ROWB]) { const z = s.z + s.face * 1.95, ws = add(R, new THREE.BoxGeometry(1.75, 0.12, 0.2), concM, s.x, 0.06, z); ws.receiveShadow = true;
      add(R, new THREE.BoxGeometry(1.75, 0.006, 0.06), ylw, s.x, 0.121, z - s.face * 0.05, false);
      const cap = add(R, new THREE.BoxGeometry(1.3 + (s.x % 3) * 0.1, 0.025, 0.16), capS, s.x + 0.12 * Math.sin(s.x), 0.132, z, false); cap.scale.x = 0.7 + 0.3 * Math.abs(Math.sin(s.x * 1.7)); }
    const as = ROWA[3], post = add(R, new THREE.CylinderGeometry(0.035, 0.035, 2.2, 12), MM("#8a8f96", 0.5, 0.6), as.x, 1.1, -0.95);
    const signT = ctex("lot_accessSign", 256, 384, (g) => { g.fillStyle = "#f6f6f2"; g.fillRect(0, 0, 256, 384); g.fillStyle = "#2a5cbe"; g.fillRect(28, 24, 200, 200); g.strokeStyle = "#fff"; g.fillStyle = "#fff"; g.lineWidth = 12;
      g.beginPath(); g.arc(118, 150, 46, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(134, 64, 15, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(130, 84); g.lineTo(122, 140); g.lineTo(170, 140); g.lineTo(184, 190); g.stroke();
      g.fillStyle = "#1d2230"; g.textAlign = "center"; g.font = "800 44px sans-serif"; g.fillText("RESERVED", 128, 280); g.font = "700 30px sans-serif"; g.fillText("PARKING", 128, 324); g.strokeStyle = "#1d2230"; g.lineWidth = 6; g.strokeRect(6, 6, 244, 372); });
    const sg = add(R, new THREE.PlaneGeometry(0.45, 0.68), new THREE.MeshStandardMaterial({ map: signT, roughness: 0.6, side: THREE.DoubleSide }), as.x, 1.85, -1.0, true); sg.rotation.y = Math.PI; post.castShadow = true;
    const grate = add(R, new THREE.BoxGeometry(0.9, 0.02, 0.6), MM("#2c2d30", 0.6, 0.7), -2.5, 0.008, -12.35, false);
    for (let k = -3; k <= 3; k++) add(R, new THREE.BoxGeometry(0.03, 0.022, 0.52), MM("#0c0c0d", 0.9), -2.5 + k * 0.11, 0.01, -12.35, false); grate.receiveShadow = true; }
  // sidewalks (concrete slabs with joints), kerbs, the street with a faded centre line and slushy wheel tracks
  const walkM = phMat("concrete_floor_painted", 1.5, { rx: 40 / 1.5, ry: 2 / 1.5, bright: 0.95, rough: 0.85 });
  for (const [z0, z1] of [[6.5, 8.5], [17, 19.6]]) { const s = add(R, new THREE.BoxGeometry(80, 0.14, z1 - z0), walkM, 0, 0.07, (z0 + z1) / 2); s.castShadow = false;
    for (let x = -40; x <= 40; x += 1.5) add(R, new THREE.BoxGeometry(0.02, 0.005, z1 - z0), MM("#6d6e70", 0.9), x, 0.142, (z0 + z1) / 2, false);
    add(R, new THREE.BoxGeometry(80, 0.16, 0.18), MM("#b9bcc0", 0.8), 0, 0.08, z0 === 6.5 ? 8.5 : 17); }
  const sideSnow = snowMat(10); sideSnow.transparent = true; sideSnow.opacity = 0.92;
  for (const [x, z, w2, d2] of [[-24, 7.5, 32, 2], [21, 7.5, 24, 2], [0, 18.3, 80, 2.6]]) { const s = add(R, new THREE.PlaneGeometry(w2, d2), sideSnow, x, 0.146, z, false); s.rotation.x = -Math.PI / 2; s.renderOrder = 1; }
  const streetM = phMat("asphalt_02", 3.5, { rx: 80 / 3.5, ry: 8.5 / 3.5, bright: 0.95, rough: 0.9, env: 0.25 }); const st = add(R, new THREE.PlaneGeometry(80, 8.5), streetM, 0, 0.002, 12.75, false); st.rotation.x = -Math.PI / 2;
  const yl = MM("#d9b03a", 0.6); for (let x = -40; x < 40; x += 1) add(R, new THREE.PlaneGeometry(0.11, 0.6), yl, x + 0.3, 0.006, 12.75, false).rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  const slush = ctex("lot_slush", 1024, 256, (g) => { const r = rnd(4); g.fillStyle = "rgba(235,238,242,0.9)"; g.fillRect(0, 0, 1024, 256); g.globalCompositeOperation = "destination-out";
    for (const y of [40, 92, 160, 212]) { g.fillStyle = "rgba(0,0,0,0.95)"; for (let x = 0; x < 1024; x += 4) g.fillRect(x, y + Math.sin(x * 0.01) * 3 + (r() - 0.5) * 3, 5, 16 + r() * 4); } g.globalCompositeOperation = "source-over"; });
  slush.repeat.set(4, 1); const slM = snowMat(40, "#e3e7ec"); slM.alphaMap = slush; slM.transparent = true; slM.depthWrite = false; const sl = add(R, new THREE.PlaneGeometry(80, 8.5), slM, 0, 0.008, 12.75, false); sl.rotation.x = -Math.PI / 2; sl.renderOrder = 1;
  ph(R, "water_manhole_cover", -6, 0.005, 13.2, { ry: 0.4 });
  // plowed berms along the kerbs (gap at the lot entrance) and piles in the lot corners
  for (const [x0, x1, z] of [[-40, 2.5, 6.15], [9.5, 40, 6.15], [-40, -1.5, 19.9], [6, 40, 19.9]]) { const b = berm(x1 - x0, 1.3, 0.55, x0, pileM); b.position.set((x0 + x1) / 2, 0.0, z); R.add(b); }
  for (const [x, z, rx, rz, h, s] of [[-16.6, -19.8, 2.4, 1.8, 1.7, 1], [16.4, -19.6, 2.8, 2.0, 2.0, 2], [16.8, -9.5, 1.4, 2.4, 1.2, 3], [-17.2, -9.8, 1.3, 2.0, 1.1, 4], [10.8, 4.8, 1.5, 1.1, 0.9, 5]]) { const p = snowPile(rx, rz, h, s, pileM); p.position.set(x, 0, z); R.add(p); }
  // ---- the hedge: snow-laden shrubs on a kerbed island, a soft snow mound along its foot
  const island = add(R, new THREE.BoxGeometry(LOT.hedge.x1 - LOT.hedge.x0 + 0.4, 0.16, 1.5), MM("#b3b5b8", 0.85), (LOT.hedge.x0 + LOT.hedge.x1) / 2, 0.08, 0); island.castShadow = false;
  const hm = berm(LOT.hedge.x1 - LOT.hedge.x0, 1.6, 0.42, 9, pileM); hm.position.set((LOT.hedge.x0 + LOT.hedge.x1) / 2, 0.1, 0); R.add(hm);
  const hedge = new THREE.Group(); R.add(hedge); const hr = rnd(77);
  for (let x = LOT.hedge.x0 + 0.6; x < LOT.hedge.x1 - 0.3; x += 0.95) { const part = ["shrub_02_a", "shrub_02_b", "shrub_02_c", "shrub_02_d"][Math.floor(hr() * 4)];
    const s = phPart(hedge, "shrub_02", part, x + (hr() - 0.5) * 0.25, 0.12, (hr() - 0.5) * 0.3, { ry: hr() * Math.PI * 2, s: 0.95 + hr() * 0.25, sy: 0.8 + hr() * 0.2 }); s.traverse((c) => { c.castShadow = c.receiveShadow = true; }); }
  snowifyTree(hedge, 1, 0.15, 0.55);
  // ---- parked cars (frost on the glass, snow on roof, hood and trunk, a dash icon that can light)
  const frost = new THREE.MeshPhysicalMaterial({ map: frostTex(), color: "#e4ecf4", roughness: 0.55, transparent: true, opacity: 0.86, envMapIntensity: 0.9, depthWrite: false, side: THREE.DoubleSide }); frost.userData.noInk = true;
  const carSnow = new THREE.MeshStandardMaterial({ color: "#f4f7fc", roughness: 0.8, normalMap: tex("snow_02_n.jpg", 1, 1, false) }); carSnow.userData.noInk = true;
  const icons: { m: THREE.MeshBasicMaterial; glow: THREE.MeshBasicMaterial }[] = []; const lotCars: THREE.Group[] = [];
  const PALETTE: [RealCar, string][] = [["teslamodel3", "#7c1c20"], ["mercedesbenzsprinter", "#eef0f2"], ["teslamodel3", "#1f4f8f"], ["teslamodel3", "#8d949c"], ["teslamodel3", "#18191c"], ["mercedesbenzsprinter", "#2b3f63"], ["teslamodel3", "#3f5f3a"], ["teslamodel3", "#c9c2b0"], ["teslamodel3", "#5b3a7a"]];
  const filled = [[0, 1, 2, 4, 5, 7, 9], [1, 2, 3, 6, 8, 9]]; let pi = 0;
  [ROWA, ROWB].forEach((row, ri) => filled[ri].forEach((si) => { const s = row[si], [kind, col] = PALETTE[pi++ % PALETTE.length];
    const car = makeRealCar(kind, { color: col, snow: carSnow }); car.userData.driver = false;
    car.rotation.y = s.face > 0 ? -Math.PI / 2 : Math.PI / 2; const len = (car.userData.front ?? 2.3) - (car.userData.rear ?? -2.3);
    car.position.set(s.x, 0, s.z + s.face * (2.6 - (car.userData.front ?? 2.3)) - s.face * 0.25); R.add(car); lotCars.push(car); void len;
    car.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.renderOrder === 3) { m.material = frost; } });
    // dash icon (on the centre screen for the sedans, the cluster for the vans) + a soft amber bloom inside the frosted windshield
    const van = kind === "mercedesbenzsprinter"; const im = new THREE.MeshBasicMaterial({ map: iconTex(), transparent: true, color: new THREE.Color(0, 0, 0), depthWrite: false, toneMapped: true });
    const ic = add(car, new THREE.PlaneGeometry(0.11, 0.11), im, van ? 1.85 : 0.8, van ? 1.5 : 1.03, van ? -0.47 : 0, false); ic.rotation.y = -Math.PI / 2; ic.rotateX(-0.12); ic.renderOrder = 2;
    const gm = new THREE.MeshBasicMaterial({ map: glowTex(), color: new THREE.Color(0, 0, 0), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const gl = add(car, new THREE.PlaneGeometry(0.9, 0.6), gm, van ? 2.05 : 1.02, van ? 1.55 : 1.08, van ? -0.47 : 0, false); gl.rotation.y = Math.PI / 2; gl.rotateX(van ? -0.2 : -0.9); gl.renderOrder = 4;
    icons.push({ m: im, glow: gm });
    // a drift against the tyres on the windward side
    const dr = berm(len * 0.8, 0.5, 0.18, si + ri * 20, pileM); dr.rotation.y = Math.PI / 2; dr.position.set(car.position.x - 1.05, 0, car.position.z); R.add(dr); }));
  const iconOrder = [3, 9, 1, 6, 11, 0, 7, 4, 12, 2, 10, 5, 8].filter((i) => i < icons.length);
  // ---- the cruiser (idles in the front row)
  const cruiser = makeCruiser({ driver: false, visorDown: false }); R.add(cruiser); lastCruiser = cruiser;
  // ---- exhaust: soft puffs that rise, grow and fade from the tail pipe (deterministic in t)
  const puffM = new THREE.MeshBasicMaterial({ map: puffTex(), transparent: true, depthWrite: false, color: "#dfe5ec", opacity: 1 });
  const puffs = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), puffM.clone()); m.renderOrder = 7; m.userData.noInk = true; R.add(m); return m; });
  // ---- the cat on a hood
  const cat = new THREE.Group(); { const t0 = TEX.get("cat") ?? null, k = 0.13 / 260, Wc = 600 * k, Hc = 630 * k, FEET = 598;
    const geo = new THREE.PlaneGeometry(Wc, Hc).translate(0, Hc / 2 - (630 - FEET) * k, 0), mat = charMat(t0); const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.renderOrder = 2; m.userData.noInk = true;
    const v = new THREE.Vector3(); m.onBeforeRender = (_r, _s, cam) => { if (!m.parent) return; v.setFromMatrixPosition(cam.matrixWorld); m.parent.worldToLocal(v); m.rotation.set(0, Math.atan2(v.x - m.position.x, v.z - m.position.z), 0); m.updateMatrixWorld(); };
    cat.add(m, shadowTwin(geo, () => mat.map), contactShadow(m, mat, Wc, FEET)); cat.userData.mat = mat; }
  { const host = lotCars[LOT.cat.car]; host.add(cat); host.updateMatrixWorld(true);
    // find the hood height under the cat by a downward ray onto the body
    const rc = new THREE.Raycaster(), o = host.localToWorld(new THREE.Vector3(LOT.cat.local[0], 3, LOT.cat.local[2])); rc.set(o, new THREE.Vector3(0, -1, 0));
    const hit = rc.intersectObject(host.children[0], true)[0]; const y = hit ? host.worldToLocal(hit.point.clone()).y : 0.93; cat.position.set(LOT.cat.local[0], y + 0.06, LOT.cat.local[2]); }
  // ---- street furniture: post lanterns, lot poles, utility poles + cables, signs, hydrant, bins, barriers, fence
  const sodium = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb04a").multiplyScalar(2.6) }), floodLens = new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff1d8").multiplyScalar(2.8) });
  const lampHeads: THREE.Vector3[] = [];
  for (const x of [-26, -12, 1, 14, 27]) { ph(R, "street_lamp_01", x, 0.14, 7.6, { ry: Math.PI }); lampHeads.push(new THREE.Vector3(x, 3.3, 7.6)); }
  for (const x of [-20, -6, 8, 22]) ph(R, "street_lamp_01", x, 0.14, 18.6, { ry: 0 });
  const poleHeads = [...sodiumPole(R, -11, -10.1, [sodium]), ...sodiumPole(R, 1.5, -10.1, [sodium]), ...sodiumPole(R, 13.5, -10.1, [sodium])];
  const poles = [[-31, 7.9], [-15.5, 7.9], [0, 7.9], [15.5, 7.9], [31, 7.9]];
  for (const [x, z] of poles) utilityPole(R, x, z, 0, false, floodLens);
  utilityPole(R, -16.2, -21.0, Math.PI / 2 + 0.3, true, floodLens);
  const wireM = MM("#141416", 0.6); for (let i = 0; i < poles.length - 1; i++) for (const s of [-1.05, -0.45, 0.45, 1.05]) add(R, sag(new THREE.Vector3(poles[i][0] + s, 9.55, poles[i][1]), new THREE.Vector3(poles[i + 1][0] + s, 9.55, poles[i + 1][1]), 0.45 + Math.abs(s) * 0.1), wireM, 0, 0, 0, false);
  add(R, sag(new THREE.Vector3(-15.5, 8.3, 7.9), new THREE.Vector3(-16.2, 6.8, -21), 0.6), wireM, 0, 0, 0, false);   // feed to the flood pole
  add(R, sag(new THREE.Vector3(0.3, 8.0, 7.9), new THREE.Vector3(2, 6.6, 20.4), 0.7), wireM, 0, 0, 0, false);       // service drop to the garage
  // THEGEOCIST LANE / MAIN ST corner sign on the lot corner, the lot sign by the entrance
  { const P = new THREE.Group(); P.position.set(-17.6, 0.14, 7.7); R.add(P); add(P, new THREE.CylinderGeometry(0.035, 0.035, 3.1, 10), MM("#8a8f95", 0.4, 0.7), 0, 1.55, 0);
    const b1 = add(P, new THREE.BoxGeometry(0.9, 0.15, 0.02), new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.4, metalness: 0.2 }), 0, 2.85, 0); b1.rotation.y = 0;
    const b2 = add(P, new THREE.BoxGeometry(0.9, 0.15, 0.02), new THREE.MeshStandardMaterial({ map: sign2Tex(), roughness: 0.4, metalness: 0.2 }), 0, 3.03, 0); b2.rotation.y = Math.PI / 2;
    add(P, new THREE.BoxGeometry(0.86, 0.025, 0.04), capM, 0, 2.94, 0, false); add(P, new THREE.BoxGeometry(0.04, 0.025, 0.86), capM, 0, 3.12, 0, false); }
  { const P = new THREE.Group(); P.position.set(9.8, 0.14, 6.0); R.add(P); add(P, new THREE.CylinderGeometry(0.03, 0.03, 2.5, 10), MM("#8a8f95", 0.4, 0.7), 0, 1.25, 0);
    const s = add(P, new THREE.BoxGeometry(0.45, 0.56, 0.015), new THREE.MeshStandardMaterial({ map: lotSignTex(), roughness: 0.4 }), 0, 2.15, 0.02); s.rotation.y = Math.PI; add(P, new THREE.BoxGeometry(0.44, 0.03, 0.05), capM, 0, 2.45, 0, false); }
  ph(R, "fire_hydrant", 10.6, 0.14, 7.2, { ry: 0.5, aged: true }); ph(R, "metal_trash_can", -4.2, 0.14, 7.9, { ry: 0.3 }); ph(R, "utility_box_01", 16.5, 0.14, 8.0, { ry: Math.PI });
  for (const x of [-17.2, -15.6]) ph(R, "concrete_road_barrier", x, 0, -21.0 + 0.9, { ry: 0 });
  ph(R, "boulder_01", 3.4, 0.12, 0.5, { ry: 1.2, s: 0.55 });
  // chain-link fence across the back with snow on its rails
  const fence = new THREE.Group(); R.add(fence); for (let x = -18; x < 18; x += 2) { phPart(fence, "modular_chainlink_fence", "modular_chainlink_fence_double", x + 2, 0, -21.5); phPart(fence, "modular_chainlink_fence", "modular_chainlink_fence_post", x, 0, -21.5); }
  snowifyTree(fence, 1, 0.5, 0.85);
  const fb = berm(36, 1.4, 0.5, 31, pileM); fb.position.set(0, 0, -21.2); R.add(fb);
  // ---- across the street: Ron's garage between a closed diner block and a house
  const gar = garageFacade(lit, capM); gar.position.set(LOT.garage[0], 0, LOT.garage[2]); gar.rotation.y = Math.PI; R.add(gar);
  { const B = new THREE.Group(); B.position.set(-17.5, 0, 25.6); R.add(B); const brick = phMat("brick_wall_02", 1.6); add(B, new THREE.BoxGeometry(13, 8.5, 10), brick, 0, 4.25, 0);
    for (const x of [-4.5, -1.5, 1.5, 4.5]) windowUnit(B, x, 6.0, -5.0, 1.1, 1.4, Math.round(x + 9), lit, MM("#e9e4d8", 0.6), capM, -1);
    for (const x of [-3.2, 3.2]) windowUnit(B, x, 1.7, -5.0, 2.8, 2.0, Math.round(x + 20), lit, MM("#2a5f8f", 0.5), capM, -1);
    add(B, new THREE.BoxGeometry(13.3, 0.5, 0.5), MM("#e9e4d8", 0.6), 0, 8.5, -5); add(B, new THREE.BoxGeometry(13, 0.14, 10), capM, 0, 8.58, 0, false);
    add(B, new THREE.BoxGeometry(1.4, 0.9, 1.0), MM("#9aa0a7", 0.5, 0.5), 3, 9.0, 1); add(B, new THREE.BoxGeometry(1.4, 0.1, 1.0), capM, 3, 9.5, 1, false); }
  { const h = house(41, 9, 8, 5.6, "#c9c2a8", lit, capM); h.position.set(21.5, 0, 25.5); h.rotation.y = Math.PI; R.add(h); }
  // ---- behind the fence: bare trees, spruces, houses, a hill
  const barkM = MM("#3b332c", 0.95); const bareGeos = [bareTree(3, 8), bareTree(7, 7), bareTree(12, 9.5)]; const bareM = snowify(barkM, 0.9, 0.35, 0.8);
  const br = rnd(91); for (let i = 0; i < 14; i++) { const t = add(R, bareGeos[i % 3], bareM, -20 + i * 3.1 + (br() - 0.5) * 1.5, 0, -24.5 - br() * 6); t.rotation.y = br() * 6; t.scale.setScalar(0.8 + br() * 0.4); }
  const spruceG = [spruce(5, 9), spruce(9, 7)]; const spM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.4 }); spM.userData.noInk = true;
  for (let v = 0; v < 2; v++) { const N = 60, im = new THREE.InstancedMesh(spruceG[v], spM, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
    for (let i = 0; i < N; i++) { const a = br(), x = -90 + br() * 180, z = -70 - br() * 70 + (Math.abs(x) > 40 ? 30 : 0); ps.set(x, (z < -95 ? (z + 95) * -0.25 : 0), z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a * 6); sc.setScalar(0.8 + br() * 0.6); m4.compose(ps, q, sc); im.setMatrixAt(i, m4); }
    im.castShadow = true; im.receiveShadow = true; im.userData.noInk = true; R.add(im); }
  const houses = [[-14, -36, 0.1, "#b8c7cf"], [-1, -38, -0.05, "#d9cdb2"], [12, -35, 0.15, "#c6a896"], [24, -41, -0.2, "#aab4a0"], [-27, -42, 0.3, "#d6d2c8"]] as [number, number, number, string][];
  houses.forEach(([x, z, ry, c], i) => { const h = house(60 + i, 8 + (i % 2) * 2, 7.5, i % 2 ? 5.6 : 3.3, c, lit, capM); h.position.set(x, 0, z); h.rotation.y = ry; R.add(h);
    const fm = phPart(R, "modular_chainlink_fence", "modular_chainlink_fence_double", x + 3, 0, z + 6.5); void fm; });
  { const g = new THREE.PlaneGeometry(500, 160, 120, 40); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = Math.max(0, (-z - 0) / 80); p.setY(i, k * k * (18 + 10 * Math.sin(x * 0.02) + 6 * Math.sin(x * 0.05 + 1)) + Math.sin(x * 0.3) * Math.cos(z * 0.2) * 0.4 * k); }
    g.computeVertexNormals(); const hill = add(R, g, snowMat(60, "#e9eef6"), 0, -0.05, -135, false); hill.receiveShadow = true; }
  // ---- lights: lot pole spots (sodium), sidewalk lanterns, flood, the garage sign wash
  const spots = poleHeads.map((h, i) => { const L = new THREE.SpotLight("#ffd3a0", 0, 32, 1.05, 0.7, 1.5); L.position.copy(h); const tg = new THREE.Object3D(); tg.position.set(h.x + (h.x > 0 ? 1 : -1) * 0.5, 0, h.z + (i % 2 ? 1.2 : -1.2)); R.add(L, tg); L.target = tg;
    if (i === 2 || i === 3) { L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.0004; L.shadow.camera.near = 1; } return L; });
  const lanterns = lampHeads.map((h) => { const L = new THREE.PointLight("#ffb46a", 0, 14, 1.5); L.position.copy(h); R.add(L); return L; });
  const flood = new THREE.SpotLight("#fff0d6", 0, 40, 0.7, 0.5, 1.4); flood.position.set(-15.9, 6.4, -20.6); const ft = new THREE.Object3D(); ft.position.set(-6, 0, -12); R.add(flood, ft); flood.target = ft; flood.castShadow = true; flood.shadow.mapSize.set(1024, 1024); flood.shadow.bias = -0.0004;
  const signL = new THREE.PointLight("#ffe2b8", 0, 12, 1.4); signL.position.set(2, 6.6, 19.2); R.add(signL);
  // ---- own sky dome for dusk / night / dawn (inside the shared photo dome, writes depth so it also hides the far clouds)
  const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3(0, 0.3, -1) }, stars: { value: 0 }, moon: { value: 0 }, sunC: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(640, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, uniforms: skyU, vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: SKY_FS }));
  dome.renderOrder = -5; dome.frustumCulled = false; dome.userData.noInk = true; R.add(dome);
  R.traverse((o) => { o.userData.noInk = true; });
  let sc: THREE.Scene | null = null;
  return { root: R, update: (ctx, f) => {
    if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; }
    const t = ctx.t, mode = f.mode;
    if (mode === "day") { applyWinterLook(sc, ctx.cam.position); dome.visible = false; }
    else { const S = SKY[mode]; dome.visible = true; dome.position.copy(ctx.cam.position); R.worldToLocal(dome.position);
      skyU.top.value.set(S.top); skyU.mid.value.set(S.mid); skyU.hor.value.set(S.hor); skyU.stars.value = S.stars; skyU.moon.value = S.moon; skyU.sunC.value.set(S.sun);
      skyU.sunD.value.set(mode === "night" ? -0.4 : 0.55, mode === "night" ? 0.55 : 0.06, -0.8);
      sc.environment = envTex(mode); (sc as unknown as { environmentIntensity: number }).environmentIntensity = S.env; sc.fog = new THREE.Fog(S.fog, S.fogN, S.fogF);
      sc.traverse((o) => { const h = o as THREE.HemisphereLight, d = o as THREE.DirectionalLight;
        if (h.isHemisphereLight) { h.color.set(S.hemiS); h.groundColor.set(S.hemiG); h.intensity = S.hemiI; }
        if (d.isDirectionalLight && d.castShadow) { d.color.set(S.sun); d.intensity = S.sunI; } }); }
    const lamps = f.lampsOn ?? (mode === "day" ? 0 : SKY[mode].lamps);
    spots.forEach((L) => (L.intensity = 200 * lamps)); lanterns.forEach((L) => (L.intensity = 42 * lamps)); flood.intensity = 150 * lamps; signL.intensity = 30 * lamps;
    sodium.color.set("#ffb04a").multiplyScalar(0.3 + 2.3 * lamps); floodLens.color.set("#fff1d8").multiplyScalar(0.3 + 2.5 * lamps);
    for (const m of lit.glow) m.color.setScalar(mode === "day" ? 0.55 : 0.35 + 0.75 * lamps);
    (gar.userData.signM as THREE.MeshStandardMaterial).emissiveIntensity = 0.1 + 0.8 * lamps;
    // dash icons light in a fixed order across the lot
    const n = f.icons ?? 0; icons.forEach((ic, i) => { const on = iconOrder.indexOf(i) < n && iconOrder.indexOf(i) >= 0 ? 1 : 0; ic.m.color.setScalar(on * 3.2); ic.glow.color.setRGB(on * 0.55, on * 0.32, 0); });
    // the cruiser
    const c = f.cruiser ?? {}; const pos = c.pos ?? LOT.cruiser.pos; cruiser.position.set(pos[0], pos[1], pos[2]); cruiser.rotation.y = c.yaw ?? -LOT.cruiser.heading;
    poseRealCar(cruiser, c.steer ?? 0, c.roll ?? 0); setCruiser(cruiser, { ...c, t });
    // exhaust puffs: born at the tail pipe every 0.22 s, drift back and up, grow, fade; condense more in the cold night
    const ex = f.exhaust ?? 0; cruiser.updateMatrixWorld(true); const tip = cruiser.localToWorld((cruiser.userData.exhaust as THREE.Vector3).clone()); R.worldToLocal(tip);
    const back = new THREE.Vector3(-1, 0, 0).applyQuaternion(cruiser.quaternion);
    puffs.forEach((p, i) => { const age = ((t + i * 0.22) % 3.52) / 3.52; p.visible = ex > 0.01; if (!p.visible) return; const k = age;
      p.position.set(tip.x + back.x * (0.15 + k * 1.1) + Math.sin(i * 2.1 + t) * 0.08 * k, tip.y + 0.02 + k * k * 1.2, tip.z + back.z * (0.15 + k * 1.1) + Math.cos(i * 1.7) * 0.1 * k);
      p.scale.setScalar(0.12 + k * 0.9); p.quaternion.copy(ctx.cam.quaternion); p.rotateZ(i * 1.3 + k);
      (p.material as THREE.MeshBasicMaterial).opacity = ex * 0.75 * Math.sin(Math.PI * Math.min(1, k * 1.2)) * (1 - k); });
    // the cat's face
    const cm = cat.userData.mat as THREE.MeshStandardMaterial, want = TEX.get(f.cat === "blink" ? "cat_blink" : f.cat === "look" ? "cat_look" : "cat") ?? null; if (cm.map !== want) { cm.map = want; cm.needsUpdate = true; }
  } };
}

/** The lot as a SetModule: frame(t, shot) picks the light, the cruiser pose/state, the icons, the cat and the exhaust. */
export function makeLotSet(shots: ShotSpec[], frame: (t: number, shot: Shot) => LotFrame, name = "lot"): SetModule {
  preloadLot();
  return { name, ink: 0.0001, grade: { sat: -0.12, con: -0.02, bright: 0.04, vig: 0.18, bloom: 0.55, ao: 2.2, film: true }, shots,
    build: (root) => { const B = build(root); return { root: B.root, update: (ctx) => B.update(ctx, frame(ctx.t, ctx.shot)) }; } };
}
