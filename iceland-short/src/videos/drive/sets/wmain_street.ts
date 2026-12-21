// Main Street ground and street furniture (called by sets/wmain.ts).
// Road: Poly Haven asphalt_02 (tar-sealed cracks) cut around real potholes (dished, with slush water in them), newer
// asphalt patches, worn paint (double yellow centre, edge lines, crosswalks, stop bars), then layered decals drawn
// procedurally per 40 m section: slush with dirty ridges and tyre tracks, glossy wet wheel paths, ice patches and
// salt stains. Kerbs: granite blocks with joints, inlet drains with cast-iron grates, ramps with tactile pads.
// Sidewalks: individual concrete slabs with joints (some cracked, some settled), packed snow with boot prints,
// shovelled paths, salt; plowed, dirty snowbanks along the kerb with gaps at crossings and driveways.
// Furniture: lantern street lamps, wooden utility poles (modular_electricity_poles) carrying sagging cables,
// mast-arm traffic signals, THEGEOCIST LANE street-name posts, hydrants, benches, bins, planters, parking meters,
// bike racks, newspaper boxes, a mailbox, manholes, street trees in grates. Spring: dry/wet clean versions.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Placed } from "./wmain";
import { needPH, ph, phPart } from "./phProps";
import { phMat, needTex } from "./winterTown";
import { SW_Y, rnd, cm, paint, steel, addMesh, bx, cy, wboxT, snowMat, canvasTex, FONT, mergeStatic, text3d, detail, detailFar } from "./wmain_util";
import { snowCap } from "./wmain_bldg";
import { bareTree } from "./wmain_far";

needPH(["street_lamp_01", "fire_hydrant", "metal_trash_can", "painted_wooden_bench", "planter_box_01", "planter_box_02", "water_manhole_cover", "utility_box_01", "utility_box_02",
  "modular_electricity_poles", "modular_street_seating", "trashbag", "shrub_03", "security_camera_01"]);
needTex(["asphalt_02", "asphalt_04", "cracked_concrete", "concrete_pavement", "snow_03", "dirt", "granite_tile", "withered_grass", "sparse_grass", "metal_plate", "rusty_metal_02"]);

export type StreetOut = { wires: THREE.Curve<THREE.Vector3>[]; update?: (t: number) => void; trees: { winter: THREE.Object3D[]; spring: THREE.Object3D[] } };
type SOpts = { spring: boolean; cross: number[]; crossW: number; garageGap: [number, number] | null; buildings: Placed[] };
const ROAD_Z: [number, number] = [210, -330], KERB_X = 5.05, SW0 = 5.2, SW1 = 9.0;
export const CROSS_NAMES = ["ELM ST", "FROST AVE"];

// ---------------------------------------------------------------- procedural decal textures
function noise2(x: number, y: number, s: number) { return Math.sin(x * 1.7 + s) * Math.sin(y * 1.3 + s * 2) * 0.5 + Math.sin(x * 4.1 - y * 3.3 + s * 3) * 0.3 + Math.sin(x * 9.7 + y * 8.1) * 0.2; }
/** Slush mask for a 10 m x L m road section: snow at the kerbs, a dirty ridge on the centre line and between the
 *  wheel paths, clean tyre tracks. RGB = slush colour (white -> grey-brown), A = coverage. */
function slushTex(key: string, L: number, res: number, seed: number, spring: boolean) {
  const W = Math.round(res / 4), H = res;
  return canvasTex("slush" + key, W, H, (g) => {
    const img = g.createImageData(W, H), d = img.data, r = rnd(seed);
    const wobble = Array.from({ length: 8 }, () => r() * 6);
    for (let j = 0; j < H; j++) { const z = (j / H) * L;
      const wob = 0.12 * Math.sin(z * 0.21 + wobble[0]) + 0.06 * Math.sin(z * 0.7 + wobble[1]);
      for (let i = 0; i < W; i++) { const x = (i / W) * 10 - 5 + wob, ax = Math.abs(x), n = noise2(x * 3, z * 1.5, seed), n2 = noise2(x * 11, z * 9, seed + 3);
        // wheel paths: lanes centred at +-2.5, wheels 1.6 m apart -> tracks at |x| = 1.7 and 3.3 (0.45 m wide)
        const tr = Math.min(Math.abs(ax - 1.72), Math.abs(ax - 3.32)); const track = tr < 0.24 ? 1 : tr < 0.36 ? (0.36 - tr) / 0.12 : 0;
        let a = 0;
        if (ax > 4.2) a = Math.min(1, (ax - 4.2) / 0.5) * (0.85 + 0.15 * n);                   // kerb-side snow
        else if (ax < 0.45) a = (0.55 + 0.35 * n) * (1 - ax / 0.45) + 0.25;                     // centre ridge
        else a = (ax > 2.0 && ax < 3.0 ? 0.5 : 0.28) + 0.25 * n + 0.12 * n2;                    // between wheel paths
        a = Math.max(0, Math.min(1, a * (1 - 0.92 * track) + 0.06 * n2));
        if (spring) a *= 0;
        const dirt = Math.max(0, Math.min(1, 0.5 - 0.35 * n + (ax < 4.5 ? 0.25 : -0.2)));
        const k = (j * W + i) * 4; d[k] = 236 - dirt * 70; d[k + 1] = 236 - dirt * 78; d[k + 2] = 238 - dirt * 92; d[k + 3] = Math.round(a * 255); } }
    g.putImageData(img, 0, 0);
  }, true);
}
/** Wet wheel paths + melt (alpha), with darker puddle blobs. */
function wetTex(key: string, L: number, res: number, seed: number, spring: boolean) {
  const W = Math.round(res / 8), H = Math.round(res / 2);
  return canvasTex("wet" + key, W, H, (g) => {
    const img = g.createImageData(W, H), d = img.data;
    for (let j = 0; j < H; j++) { const z = (j / H) * L; for (let i = 0; i < W; i++) { const x = (i / W) * 10 - 5, ax = Math.abs(x), n = noise2(x * 2, z * 0.8, seed + 5);
      const tr = Math.min(Math.abs(ax - 1.72), Math.abs(ax - 3.32)); let a = tr < 0.4 ? 0.85 - tr : 0.15; a += Math.max(0, n - 0.35) * 1.4; if (spring) a = 0.35 + Math.max(0, n - 0.1) * 1.2;
      const k = (j * W + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255); } }
    g.putImageData(img, 0, 0);
  }, false);
}
/** Irregular blob alpha (ice patches, salt stains, slush piles). */
function blobTex(key: string, kind: "ice" | "salt" | "patch" | "puddle") {
  return canvasTex("blob" + key, 256, 256, (g) => { g.clearRect(0, 0, 256, 256); let s = key.length * 31 + 7; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    if (kind === "salt") { for (let i = 0; i < 2400; i++) { const a = r() * 7, rr = Math.pow(r(), 0.6) * 120; const x = 128 + Math.cos(a) * rr, y = 128 + Math.sin(a) * rr * 0.7; g.fillStyle = `rgba(250,248,240,${0.25 + r() * 0.6})`; g.fillRect(x, y, 1 + r() * 2.5, 1 + r() * 2.5); }
      const gr = g.createRadialGradient(128, 128, 10, 128, 128, 120); gr.addColorStop(0, "rgba(240,238,230,0.35)"); gr.addColorStop(1, "rgba(240,238,230,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return; }
    g.fillStyle = kind === "patch" ? "#fff" : "rgba(255,255,255,0.95)"; g.filter = kind === "patch" ? "blur(3px)" : "blur(9px)"; g.beginPath();
    const n = 26, base = kind === "patch" ? 0 : 1; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = kind === "patch" ? 118 : 70 + r() * 45 * base; const x = 128 + Math.cos(a) * rr * (kind === "patch" ? 1 : 1.0), y = 128 + Math.sin(a) * rr * (kind === "patch" ? 1 : 0.62); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.fill(); g.filter = "none"; if (kind !== "patch") { g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.6})`; g.beginPath(); g.arc(r() * 256, r() * 256, 4 + r() * 14, 0, 7); g.fill(); } g.globalCompositeOperation = "source-over"; } }, false);
}
/** Worn road paint (alpha): solid with chips and wear. */
const paintWearTex = () => canvasTex("paintwear", 64, 512, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 512); g.globalCompositeOperation = "destination-out"; let s = 5; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`; g.beginPath(); g.ellipse(r() * 64, r() * 512, 1 + r() * 6, 1 + r() * 10, r() * 3, 0, 7); g.fill(); } g.globalCompositeOperation = "source-over"; }, false);
/** Sidewalk snow: packed snow with boot prints, piled edges at the wall and the kerb (u across 0 = kerb .. 1 = wall). */
function walkSnowTex(key: string, L: number, seed: number, spring: boolean) {
  return canvasTex("walk" + key, 128, 1024, (g) => {
    const W = 128, H = 1024, img = g.createImageData(W, H), d = img.data;
    for (let j = 0; j < H; j++) { const z = (j / H) * L; for (let i = 0; i < W; i++) { const u = i / W, n = noise2(u * 9, z * 1.1, seed), n2 = noise2(u * 31, z * 13, seed + 1);
      let a = u < 0.2 ? 0.9 - u * 2 : u > 0.82 ? 0.55 + (u - 0.82) * 2.4 : 0.22 + 0.22 * n + 0.1 * n2; a = Math.max(0, Math.min(1, a)); if (spring) a = 0;
      const k = (j * W + i) * 4, c = 238 - Math.max(0, n2) * 30; d[k] = c; d[k + 1] = c; d[k + 2] = c + 6; d[k + 3] = Math.round(a * 255); } }
    g.putImageData(img, 0, 0);
    if (spring) return;
    // boot prints along two walking lines (compressed, slightly darker snow with tread bars)
    let s = seed * 7 + 3; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (const lane of [0.42, 0.6]) { let y = r() * 30; let left = 1; while (y < H) { const x = lane * W + (left ? -5 : 5) + (r() - 0.5) * 3; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.3 + (lane > 0.5 ? Math.PI : 0));
        g.fillStyle = "rgba(200,205,212,0.85)"; g.beginPath(); g.ellipse(0, -5, 3.4, 6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 7, 3, 3.6, 0, 0, 7); g.fill();
        g.fillStyle = "rgba(170,176,186,0.9)"; for (let t = -9; t < 2; t += 2.4) g.fillRect(-2.6, t, 5.2, 1); g.restore(); y += 14 + r() * 3; left ^= 1; } }
  }, true);
}

// ---------------------------------------------------------------- modelled street furniture
/** Cast-iron kerb inlet: grate in the gutter (frame + bars) and a throat opening in the kerb face. */
function drain(p: THREE.Object3D, x: number, z: number, side: number) {
  const iron = steel("#2a2b2d", 0.6), G = new THREE.Group(); G.position.set(x, 0.0, z); p.add(G);
  bx(G, 0.5, 0.03, 0.9, iron, 0, 0.022, 0); bx(G, 0.42, 0.025, 0.82, paint("#0b0c0d", 1), 0, 0.016, 0, false);
  for (let i = 0; i < 9; i++) bx(G, 0.4, 0.028, 0.03, iron, 0, 0.026, -0.36 + i * 0.09);
  bx(G, 0.04, 0.05, 0.9, iron, side * 0.25, 0.06, 0);
  return G;
}
/** Galvanised street-name post: round pole, cast finial cap, two crossed green blades with white border + text. */
function nameSign(p: THREE.Object3D, x: number, z: number, a: string, b: string, ry: number) {
  const G = new THREE.Group(); G.position.set(x, SW_Y, z); G.rotation.y = ry; p.add(G);
  const galv = steel("#a9adb1", 0.35); cy(G, 0.04, 0.045, 3.2, galv, 0, 1.6, 0, 14); cy(G, 0.09, 0.1, 0.08, galv, 0, 0.04, 0, 14);
  for (const [txt, yy, rot] of [[a, 3.05, 0], [b, 2.82, Math.PI / 2]] as [string, number, number][]) {
    const B = new THREE.Group(); B.position.set(0, yy, 0); B.rotation.y = rot; G.add(B);
    const tex = canvasTex("blade" + txt, 1024, 192, (g) => { g.fillStyle = "#0f6b3a"; g.fillRect(0, 0, 1024, 192); g.strokeStyle = "#f4f6f2"; g.lineWidth = 10; g.beginPath(); g.roundRect(10, 10, 1004, 172, 18); g.stroke();
      g.fillStyle = "#f4f6f2"; g.textAlign = "center"; g.textBaseline = "middle"; let fs = 128; g.font = `800 ${fs}px ${FONT}`; while (g.measureText(txt).width > 920) { fs -= 4; g.font = `800 ${fs}px ${FONT}`; } g.fillText(txt, 512, 100); });
    const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.1, envMapIntensity: 0.8 }); face.userData.noInk = true; const edge = paint("#0f6b3a", 0.4);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 0.012), [edge, edge, edge, edge, face, face]); blade.castShadow = true; blade.receiveShadow = true; blade.userData.noInk = true; blade.userData.keep = true; B.add(blade);
    bx(B, 0.14, 0.32, 0.05, galv, 0, 0, 0); }                                                   // cast bracket clamping the blade to the pole
  addMesh(G, new THREE.SphereGeometry(0.055, 12, 8), galv, 0, 3.24, 0);
  return G;
}
/** Mast-arm traffic signal: tapered steel pole on a base, arm out over the road, two 3-lamp heads with visors and
 *  backplates, a street-name sign on the arm. Faces local +z (traffic coming from +z sees the lamps). */
function signalHead(p: THREE.Object3D, x: number, y: number, z: number, lit: "r" | "y" | "g") {
  const G = new THREE.Group(); G.position.set(x, y, z); p.add(G); const body = paint("#20232a", 0.5);
  bx(G, 0.36, 1.02, 0.3, body, 0, 0, 0); bx(G, 0.56, 1.22, 0.02, paint("#111", 0.6), 0, 0, -0.15);
  bx(G, 0.58, 1.24, 0.012, paint("#f2d21a", 0.5), 0, 0, -0.165);                              // reflective border
  ([["r", 0.32, "#ff2a1a"], ["y", 0, "#ffb31a"], ["g", -0.32, "#2aff7a"]] as [string, number, string][]).forEach(([k, yy, c]) => {
    const on = k === lit, lm = on ? cm("sig" + c, () => new THREE.MeshStandardMaterial({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 3, roughness: 0.3 })) : cm("sigoff" + c, () => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.18), roughness: 0.2 }));
    const lens = addMesh(G, new THREE.CylinderGeometry(0.11, 0.11, 0.02, 24), lm, 0, yy, 0.16, false); lens.rotation.x = Math.PI / 2;
    const vis = addMesh(G, new THREE.CylinderGeometry(0.13, 0.13, 0.22, 20, 1, true, -Math.PI / 2 - 1.3, 2.6 + Math.PI), body, 0, yy + 0.01, 0.26); vis.rotation.x = Math.PI / 2; (vis.material as THREE.Material).side = THREE.DoubleSide; });
  return G;
}
function trafficSignal(p: THREE.Object3D, x: number, z: number, ry: number, armLen: number, street: string, phase: "r" | "g") {
  const G = new THREE.Group(); G.position.set(x, SW_Y, z); G.rotation.y = ry; p.add(G);
  const pm = paint("#2a2d33", 0.45), H = 6.4;
  bx(G, 0.5, 0.5, 0.5, cm("sigbase", () => phMat("asphalt_04", 1, { color: "#bdbab2" })), 0, 0.15, 0); cy(G, 0.14, 0.17, 0.3, pm, 0, 0.45, 0, 16);
  cy(G, 0.09, 0.13, H, pm, 0, H / 2 + 0.3, 0, 16); addMesh(G, new THREE.SphereGeometry(0.1, 12, 8), pm, 0, H + 0.32, 0);
  const arm = cy(G, 0.07, 0.1, armLen, pm, armLen / 2, H - 0.3, 0, 12); arm.rotation.z = Math.PI / 2 + 0.03;
  const brace = new THREE.LineCurve3(new THREE.Vector3(0, H - 1.4, 0), new THREE.Vector3(armLen * 0.4, H - 0.32, 0)); addMesh(G, new THREE.TubeGeometry(brace, 1, 0.03, 6), pm, 0, 0, 0);
  for (const f of [0.55, 0.92]) { const hx = armLen * f; cy(G, 0.02, 0.02, 0.3, pm, hx, H - 0.45, 0, 6); signalHead(G, hx, H - 1.15, 0, phase === "g" ? "g" : "r").rotation.y = 0; }
  // pedestrian head + push button on the pole, name sign on the arm
  bx(G, 0.32, 0.34, 0.2, paint("#e0b81a", 0.5), 0, 2.9, 0.18); const ped = addMesh(G, new THREE.PlaneGeometry(0.24, 0.24), cm("pedhand", () => new THREE.MeshStandardMaterial({ color: "#ff6a1a", emissive: new THREE.Color("#ff6a1a"), emissiveIntensity: 1.8 })), 0, 2.9, 0.285, false); void ped;
  bx(G, 0.1, 0.16, 0.08, paint("#e0b81a", 0.5), 0, 1.1, 0.14); cy(G, 0.03, 0.03, 0.02, steel("#c8ccd0"), 0, 1.12, 0.19).rotation.x = Math.PI / 2;
  const tex = canvasTex("armsign" + street, 1024, 160, (g) => { g.fillStyle = "#0f6b3a"; g.fillRect(0, 0, 1024, 160); g.strokeStyle = "#f4f6f2"; g.lineWidth = 8; g.strokeRect(8, 8, 1008, 144); g.fillStyle = "#f4f6f2"; g.font = `800 104px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(street, 512, 84); });
  const sm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }); sm.userData.noInk = true; const e = paint("#0f6b3a");
  const sg = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 0.02), [e, e, e, e, sm, sm]); sg.position.set(armLen * 0.25, H - 0.3, 0.0); sg.position.y = H - 0.62; sg.castShadow = true; sg.userData.keep = true; G.add(sg);
  return G;
}
/** Parking meter: post, cast head with a dial window and coin slot, chrome dome. */
function meter(p: THREE.Object3D, x: number, z: number, ry: number) {
  const G = new THREE.Group(); G.position.set(x, SW_Y, z); G.rotation.y = ry; p.add(G); const gm = paint("#5f6a6e", 0.45);
  cy(G, 0.035, 0.035, 1.05, gm, 0, 0.52, 0, 10); bx(G, 0.2, 0.28, 0.14, gm, 0, 1.2, 0);
  addMesh(G, new THREE.SphereGeometry(0.11, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), steel("#c8ccd0", 0.2), 0, 1.34, 0).scale.z = 0.7;
  const win = addMesh(G, new THREE.CircleGeometry(0.06, 16), cm("meterwin", () => new THREE.MeshPhysicalMaterial({ color: "#e8eef0", roughness: 0.05, clearcoat: 1 })), 0, 1.24, 0.072, false); void win;
  bx(G, 0.04, 0.01, 0.01, paint("#111"), 0, 1.13, 0.072, false); bx(G, 0.03, 0.12, 0.012, paint("#d33"), 0.0, 1.24, 0.073, false);
  return G;
}
/** Hoop bike rack (three galvanised staples on a rail). */
function bikeRack(p: THREE.Object3D, x: number, z: number, ry: number) {
  const G = new THREE.Group(); G.position.set(x, SW_Y, z); G.rotation.y = ry; p.add(G); const m = steel("#b8bcc0", 0.3);
  for (let i = 0; i < 3; i++) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.35, 0, 0), new THREE.Vector3(-0.35, 0.7, 0), new THREE.Vector3(-0.2, 0.86, 0), new THREE.Vector3(0.2, 0.86, 0), new THREE.Vector3(0.35, 0.7, 0), new THREE.Vector3(0.35, 0, 0)]);
    addMesh(G, new THREE.TubeGeometry(c, 24, 0.025, 8), m, 0, 0, -0.5 + i * 0.5); }
  return G;
}
/** Newspaper vending box (fictional title), on four short legs. */
function newsBox(p: THREE.Object3D, x: number, z: number, ry: number, col: string, title: string) {
  const G = new THREE.Group(); G.position.set(x, SW_Y, z); G.rotation.y = ry; p.add(G); const m = paint(col, 0.4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(G, 0.015, 0.015, 0.3, steel("#555"), sx * 0.2, 0.15, sz * 0.18, 6);
  bx(G, 0.5, 0.75, 0.42, m, 0, 0.67, 0); bx(G, 0.52, 0.05, 0.44, m, 0, 1.07, 0);
  const tex = canvasTex("news" + title, 256, 128, (g) => { g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#111"; g.font = `900 34px ${FONT}`; g.textAlign = "center"; g.fillText(title, 128, 40); g.font = `800 18px ${FONT}`; g.fillText("COLD SNAP GRIPS TOWN", 128, 74); g.fillRect(20, 88, 216, 3); g.fillRect(20, 98, 160, 3); g.fillRect(20, 108, 190, 3); });
  const pm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }); pm.userData.noInk = true;
  addMesh(G, new THREE.PlaneGeometry(0.4, 0.2), pm, 0, 0.82, 0.215, false);
  const gl = addMesh(G, new THREE.PlaneGeometry(0.42, 0.3), cm("newsglass", () => new THREE.MeshPhysicalMaterial({ color: "#dfe6ea", transparent: true, opacity: 0.25, roughness: 0.05, clearcoat: 1, depthWrite: false })), 0, 0.8, 0.218, false); gl.renderOrder = 3;
  bx(G, 0.18, 0.03, 0.03, steel("#c8ccd0"), 0, 0.98, 0.23);
  return G;
}
/** Steel mail collection box on legs (fictional green livery). */
function mailbox(p: THREE.Object3D, x: number, z: number, ry: number) {
  const G = new THREE.Group(); G.position.set(x, SW_Y, z); G.rotation.y = ry; p.add(G); const m = paint("#2f5a3a", 0.4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(G, 0.04, 0.25, 0.04, m, sx * 0.22, 0.125, sz * 0.22);
  bx(G, 0.5, 0.8, 0.5, m, 0, 0.65, 0); const top = addMesh(G, new THREE.CylinderGeometry(0.25, 0.25, 0.5, 20, 1, false, 0, Math.PI), m, 0, 1.05, 0); top.rotation.z = Math.PI / 2; top.rotation.y = Math.PI / 2;
  bx(G, 0.36, 0.06, 0.04, steel("#c8ccd0", 0.3), 0, 0.98, 0.255);
  const tex = canvasTex("mailtxt", 256, 64, (g) => { g.fillStyle = "#2f5a3a"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#f4f1ea"; g.font = `900 48px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("MAIL", 128, 34); });
  const tm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }); tm.userData.noInk = true; addMesh(G, new THREE.PlaneGeometry(0.36, 0.09), tm, 0, 0.75, 0.252, false);
  return G;
}
/** Tree grate (cast iron rings) with the tree trunk base in it. */
function treeGrate(p: THREE.Object3D, x: number, z: number) {
  const G = new THREE.Group(); G.position.set(x, SW_Y - 0.005, z); p.add(G); const iron = steel("#2a2b2d", 0.6);
  bx(G, 1.2, 0.02, 1.2, paint("#3a3028", 1), 0, 0.0, 0, false);
  for (let k = 1; k <= 4; k++) { const t = addMesh(G, new THREE.TorusGeometry(0.12 * k + 0.05, 0.015, 4, 24), iron, 0, 0.012, 0, false); t.rotation.x = Math.PI / 2; }
  for (let i = 0; i < 8; i++) { const b = bx(G, 0.03, 0.02, 0.5, iron, 0, 0.012, 0, false); b.rotation.y = (i / 8) * Math.PI; }
  bx(G, 1.2, 0.025, 0.04, iron, 0, 0.012, 0.58, false); bx(G, 1.2, 0.025, 0.04, iron, 0, 0.012, -0.58, false); bx(G, 0.04, 0.025, 1.2, iron, 0.58, 0.012, 0, false); bx(G, 0.04, 0.025, 1.2, iron, -0.58, 0.012, 0, false);
  return G;
}

/** Distant stand-in for street_lamp_01 (shown beyond 60 m): fluted post, base, lantern with lit glass and a cap. */
function lampProxy(p: THREE.Object3D, x: number, z: number) {
  const G = new THREE.Group(); G.position.set(x, SW_Y, z); p.add(G); const m = paint("#1d2022", 0.5);
  cy(G, 0.12, 0.15, 0.45, m, 0, 0.22, 0, 8); cy(G, 0.05, 0.065, 3.0, m, 0, 1.9, 0, 8);
  addMesh(G, new THREE.CylinderGeometry(0.16, 0.12, 0.42, 6), cm("lampglowP", () => new THREE.MeshStandardMaterial({ color: "#fff2d6", emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 1.2, roughness: 0.3 })), 0, 3.6, 0, false);
  addMesh(G, new THREE.ConeGeometry(0.22, 0.2, 6), m, 0, 3.92, 0);
  return G;
}

// ---------------------------------------------------------------- build
export function buildStreet(R: THREE.Group, o: SOpts): StreetOut {
  const S = new THREE.Group(); S.name = "street"; R.add(S); const spring = o.spring, r = rnd(41);
  const inCross = (z: number, pad = 0) => o.cross.some((c) => Math.abs(z - c) < o.crossW / 2 + pad);
  const inGap = (z: number, side: number) => side > 0 && o.garageGap && z < o.garageGap[0] - 3 && z > o.garageGap[0] - 25;   // the garage apron (bays at z -31..-49)
  // ---- ground: snow (or spring grass/dirt) everywhere the street does not cover
  const ground = spring ? cm("grassG", () => phMat("sparse_grass", 3, { rough: 0.95 })) : snowMat();
  const gg = new THREE.PlaneGeometry(1400, 1400, 1, 1); gg.rotateX(-Math.PI / 2); const guv = gg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < guv.count; i++) guv.setXY(i, guv.getX(i) * 1400 / (spring ? 3 : 1.5), guv.getY(i) * 1400 / (spring ? 3 : 1.5));
  addMesh(S, gg, ground, 0, -0.01, -60, false);
  // ---- road surface with pothole holes
  const asph = cm("asph" + spring, () => { const m = phMat("asphalt_02", 2.6, { rough: spring ? 0.42 : 0.72, env: spring ? 0.9 : 0.4, bright: spring ? 0.82 : 1.15, nscale: 0.9 }); return m; });
  const holes: { x: number; z: number; rx: number; rz: number }[] = [];
  for (let z = 38; z > -200; z -= 16 + r() * 26) if (!inCross(z, 3)) holes.push({ x: (r() < 0.5 ? -1 : 1) * (1.2 + r() * 2.8), z, rx: 0.16 + r() * 0.22, rz: 0.13 + r() * 0.18 });
  const roadShape = (z0: number, z1: number, hs: typeof holes) => { const sh = new THREE.Shape(); sh.moveTo(-5, -z0); sh.lineTo(5, -z0); sh.lineTo(5, -z1); sh.lineTo(-5, -z1); sh.closePath();
    for (const h of hs) if (h.z < z0 - 1 && h.z > z1 + 1) { const p = new THREE.Path(); for (let i = 0; i < 14; i++) { const a = -(i / 14) * Math.PI * 2, k = 1 + 0.18 * Math.sin(a * 3 + h.z); const px = h.x + Math.cos(a) * h.rx * k, pz = h.z + Math.sin(a) * h.rz * k; i ? p.lineTo(px, -pz) : p.moveTo(px, -pz); } p.closePath(); sh.holes.push(p); }
    const g = new THREE.ShapeGeometry(sh, 2); g.rotateX(-Math.PI / 2); return g; };
  for (let z0 = ROAD_Z[0]; z0 > ROAD_Z[1]; z0 -= 60) addMesh(S, roadShape(z0, Math.max(ROAD_Z[1], z0 - 60), holes), asph, 0, 0.02, 0, false);
  // potholes: broken asphalt dish + slush water
  const dishM = cm("dish", () => phMat("asphalt_02", 1.2, { color: "#77736c", rough: 0.9 })), waterM = cm("potwater" + spring, () => new THREE.MeshPhysicalMaterial({ color: spring ? "#1e2020" : "#2a2926", roughness: 0.4, clearcoat: 0.0, envMapIntensity: 0.12, transparent: true, opacity: 0.95 }));
  for (const h of holes) { const g = new THREE.CircleGeometry(1, 14); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), rr = Math.hypot(x, y), a = Math.atan2(-y, x), k = 1 + 0.18 * Math.sin(a * 3 + h.z); p.setX(i, x * k); p.setY(i, y * k); p.setZ(i, -(1 - rr * rr) * 0.06 + 0.002); } g.computeVertexNormals(); g.rotateX(-Math.PI / 2); g.scale(h.rx * 1.18, 1, h.rz * 1.18);
    addMesh(S, g, dishM, h.x, 0.02, h.z, false); const w = new THREE.CircleGeometry(1, 16); w.rotateX(-Math.PI / 2); w.scale(h.rx * 0.8, 1, h.rz * 0.75); addMesh(S, w, waterM, h.x, -0.005, h.z, false).renderOrder = 1;
    // crumbs of asphalt around the rim
    for (let k = 0; k < 7; k++) { const a = r() * 7, d = 1.05 + r() * 0.3; const c = bx(S, 0.04 + r() * 0.05, 0.015, 0.03 + r() * 0.05, dishM, h.x + Math.cos(a) * h.rx * d, 0.028, h.z + Math.sin(a) * h.rz * d, false); c.rotation.y = r() * 3; } }
  // repaired patches (newer, darker asphalt with sealed edges)
  const patchM = cm("patch", () => { const m = phMat("asphalt_04", 1.6, { color: "#4d4f52", rough: 0.8 }); m.transparent = true; m.alphaMap = blobTex("patchA", "patch"); m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -1; return m; });
  for (let z = 30; z > -190; z -= 14 + r() * 26) { const w = 1.2 + r() * 2.4, l = 1.5 + r() * 4; const pm = new THREE.PlaneGeometry(w, l); pm.rotateX(-Math.PI / 2); addMesh(S, pm, patchM, (r() - 0.5) * 7, 0.021, z, false).renderOrder = 1; }
  // ---- paint
  const wear = paintWearTex(); wear.repeat.set(1, 1);
  const yel = cm("yel", () => new THREE.MeshStandardMaterial({ color: "#d9ab2e", roughness: 0.55, transparent: true, alphaMap: wear, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  const wht = cm("wht", () => new THREE.MeshStandardMaterial({ color: "#eeeeea", roughness: 0.55, transparent: true, alphaMap: wear, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  const strip = (m: THREE.Material, x: number, z0: number, z1: number, w: number) => { const g = new THREE.PlaneGeometry(w, z0 - z1); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (z0 - z1) / 6); const me = addMesh(S, g, m, x, 0.024, (z0 + z1) / 2, false); me.renderOrder = 2; };
  const segs: [number, number][] = []; { let a = ROAD_Z[0]; for (const c of [...o.cross].sort((p, q) => q - p)) { segs.push([a, c + o.crossW / 2 + 3]); a = c - o.crossW / 2 - 3; } segs.push([a, ROAD_Z[1]]); }
  for (const [a, b] of segs) { for (const x of [-0.12, 0.12]) strip(yel, x, a, b, 0.1); for (const x of [-4.55, 4.55]) strip(wht, x, a, b, 0.12); }
  for (const c of o.cross) { for (const s of [-1, 1]) { const zc = c + s * (o.crossW / 2 + 1.5); for (let x = -4.4; x <= 4.4; x += 0.9) { const g = new THREE.PlaneGeometry(0.5, 2.6); g.rotateX(-Math.PI / 2); addMesh(S, g, wht, x, 0.024, zc, false).renderOrder = 2; }
      const sb = new THREE.PlaneGeometry(4.6, 0.4); sb.rotateX(-Math.PI / 2); addMesh(S, sb, wht, s * 2.4, 0.024, zc + s * 2.0, false).renderOrder = 2; } }
  // ---- slush / wet / ice / salt decal layers per 40 m section
  const SEC = 40; let si = 0;
  for (let z0 = ROAD_Z[0]; z0 > ROAD_Z[1]; z0 -= SEC, si++) { const hero = z0 <= 60 && z0 > -100, res = hero ? 2048 : 1024, v = si % 5;
    const sl = cm("slushM" + v + res + spring, () => { const m = new THREE.MeshStandardMaterial({ map: slushTex("s" + v + res + spring, SEC, res, v * 13 + 1, spring), roughness: 0.6, envMapIntensity: 0.6, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); m.normalMap = (snowMat() as THREE.MeshStandardMaterial).normalMap; return m; });
    const wt = cm("wetM" + v + spring, () => new THREE.MeshPhysicalMaterial({ color: "#26272a", roughness: 0.42, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.45, envMapIntensity: 0.35, transparent: true, opacity: 0.4, alphaMap: wetTex("w" + v + spring, SEC, 1024, v * 7 + 2, spring), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    for (const [m, ro] of [[wt, 3], [sl, 4]] as [THREE.Material, number][]) { if (spring && m === sl) continue; const g = new THREE.PlaneGeometry(10, SEC); g.rotateX(-Math.PI / 2); addMesh(S, g, m, 0, 0.025, z0 - SEC / 2, false).renderOrder = ro; } }
  if (!spring) {
    const iceM = cm("iceG", () => new THREE.MeshPhysicalMaterial({ color: "#8a949a", roughness: 0.34, clearcoat: 0.3, clearcoatRoughness: 0.4, envMapIntensity: 0.45, transparent: true, opacity: 0.32, alphaMap: blobTex("iceA", "ice"), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 }));
    const saltM = cm("saltG", () => new THREE.MeshStandardMaterial({ color: "#bdbab0", roughness: 0.95, transparent: true, opacity: 0.38, alphaMap: blobTex("saltA", "salt"), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }));
    for (let z = 50; z > -200; z -= 6 + r() * 14) { const g = new THREE.PlaneGeometry(0.8 + r() * 2.2, 0.6 + r() * 1.6); g.rotateX(-Math.PI / 2); g.rotateY(r() * 3); addMesh(S, g, iceM, (r() < 0.5 ? -1 : 1) * (3.8 + r() * 0.9), 0.027, z, false).renderOrder = 5; }
    for (let z = 60; z > -210; z -= 3 + r() * 6) { const g = new THREE.PlaneGeometry(1.5 + r() * 2.5, 1.5 + r() * 2.5); g.rotateX(-Math.PI / 2); g.rotateY(r() * 3); addMesh(S, g, saltM, (r() - 0.5) * 9, 0.028, z, false).renderOrder = 6; }
    // salt crystals: instanced grit near the kerbs and crossings (visible in close-ups)
    const grit = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.006, 0), cm("grit", () => new THREE.MeshStandardMaterial({ color: "#f6f4ee", roughness: 0.4 })), 9000); const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3();
    for (let i = 0; i < 9000; i++) { const zz = 40 - r() * 120, xx = (r() < 0.5 ? -1 : 1) * (3.5 + r() * 1.5) * (r() < 0.2 ? 0.3 : 1); sv.setScalar(0.6 + r() * 1.4); mt.compose(new THREE.Vector3(xx, 0.028, zz), q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, 0)), sv); if (i < 1800) grit.setMatrixAt(i, mt); }
    grit.count = 1800;   // sparse, scattered grit (no dense speckle); the loop still draws all 9000 randoms so the rest of the street keeps its layout
    grit.receiveShadow = true; S.add(grit);
  }
  // ---- kerbs (granite blocks with joints), sidewalks (slabs), ramps, drains
  const kerbM = cm("kerb", () => phMat("granite_tile", 1.0, { color: "#b9b6ae", rough: 0.75 })), slabMs = ["#c9c6be", "#bdbab2", "#d2cfc6"].map((c) => cm("slab" + c, () => phMat("asphalt_04", 1.4, { color: c, rough: 0.85 }))), crackM = cm("crackslab", () => phMat("cracked_concrete", 1.3, { color: "#d6d2ca", rough: 0.85 }));
  const crossSW = (z: number) => o.cross.some((c) => Math.abs(z - c) < o.crossW / 2 + 0.2);
  for (const side of [-1, 1]) {
    const K = new THREE.Group(), SL = new THREE.Group();
    for (let z = ROAD_Z[0]; z > ROAD_Z[1]; z -= 1.2) { if (crossSW(z - 0.6)) continue; const ramp = o.cross.some((c) => Math.abs(z - 0.6 - (c + o.crossW / 2 + 1.5)) < 1.3 || Math.abs(z - 0.6 - (c - o.crossW / 2 - 1.5)) < 1.3);
      const g = wboxT(0.24, ramp ? 0.03 : 0.13, 1.19, 1); addMesh(K, g, kerbM, side * KERB_X, (ramp ? 0.03 : 0.13) / 2 + 0.0, z - 0.6); }
    // slabs: three across, 1.5 m long, 8 mm joints, some settled/tilted, a few cracked
    for (let z = ROAD_Z[0] - 0.75; z > ROAD_Z[1]; z -= 1.5) { if (crossSW(z)) continue; for (let k = 0; k < 3; k++) { const w = (SW1 - SW0) / 3, x = side * (SW0 + w * (k + 0.5));
      const m = r() < 0.06 ? crackM : slabMs[Math.floor(r() * 3)]; const sl = addMesh(SL, wboxT(w - 0.01, 0.1, 1.49, 1.4), m, x, SW_Y - 0.05 - (r() < 0.1 ? 0.008 : 0), z, false); sl.rotation.set((r() - 0.5) * 0.006, 0, (r() - 0.5) * 0.006); } }
    addMesh(SL, new THREE.PlaneGeometry(SW1 - SW0, ROAD_Z[0] - ROAD_Z[1]).rotateX(-Math.PI / 2), paint("#3d3b38", 1), side * (SW0 + SW1) / 2, SW_Y - 0.07, (ROAD_Z[0] + ROAD_Z[1]) / 2, false);
    S.add(mergeStatic(K)); S.add(mergeStatic(SL, false));
    for (let z = 36; z > -200; z -= 28 + r() * 8) if (!inCross(z, 4) && !inGap(z, side)) drain(S, side * 4.7, z, side);
    // sidewalk snow decal (packed snow with boot prints), per 40 m
    for (let z0 = ROAD_Z[0], k = 0; z0 > ROAD_Z[1]; z0 -= SEC, k++) { if (spring) break; const m = cm("walkM" + (k % 4) + side, () => { const mm = new THREE.MeshStandardMaterial({ map: walkSnowTex("ws" + (k % 4) + side, SEC, k * 3 + (side > 0 ? 1 : 2), spring), roughness: 0.75, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); return mm; });
      const g = new THREE.PlaneGeometry(SW1 - SW0, SEC); g.rotateX(-Math.PI / 2); if (side < 0) g.rotateY(Math.PI); addMesh(S, g, m, side * (SW0 + SW1) / 2, SW_Y + 0.003, z0 - SEC / 2, false).renderOrder = 3; }
    // cross-street sidewalks + kerbs along x
    for (const c of o.cross) for (const s of [-1, 1]) { const zz = c + s * (o.crossW / 2 - 1.9), x0 = side * SW1, x1 = side * 200; const len = Math.abs(x1 - x0);
      addMesh(S, wboxT(len, 0.1, 3.8, 1.4), slabMs[1], (x0 + x1) / 2, SW_Y - 0.05, zz, false); addMesh(S, wboxT(len, 0.13, 0.24, 1), kerbM, (x0 + x1) / 2, 0.065, c + s * (o.crossW / 2 - 4.0), false);
      addMesh(S, roadStrip(len, 10), asph, (x0 + x1) / 2, 0.02, c, false); }
  }
  // corner pads (sidewalk at each intersection corner)
  for (const c of o.cross) for (const sx of [-1, 1]) for (const s of [-1, 1]) addMesh(S, wboxT(SW1 - SW0 + 0.0, 0.1, 3.8, 1.4), slabMs[0], sx * (SW0 + SW1) / 2, SW_Y - 0.05, c + s * (o.crossW / 2 - 1.9), false);
  // tactile pads at the ramps
  const tact = cm("tactile", () => new THREE.MeshStandardMaterial({ color: "#d8b21e", roughness: 0.6 }));
  for (const c of o.cross) for (const sx of [-1, 1]) for (const s of [-1, 1]) { const zc = c + s * (o.crossW / 2 + 1.5), pts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const d = new THREE.CylinderGeometry(0.012, 0.018, 0.008, 8); d.translate(sx * (SW0 + 0.15 + i * 0.1), SW_Y + 0.004, zc - 0.4 + j * 0.1); pts.push(d); }
    const pad = new THREE.PlaneGeometry(0.62, 0.82).rotateX(-Math.PI / 2); addMesh(S, pad, tact, sx * (SW0 + 0.4), SW_Y + 0.002, zc, false); addMesh(S, mergeGeometries(pts)!, tact, 0, 0, 0, false); }
  // ---- snowbanks (plowed, dirty) along both kerbs
  if (!spring) {
    const bankM = cm("bankM", () => { const t = canvasTex("dirtysnow", 256, 256, (g) => { const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, "#8c8378"); gr.addColorStop(0.28, "#b9b3aa"); gr.addColorStop(0.55, "#e6e8ea"); gr.addColorStop(1, "#f6f8fa"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
        let s = 9; const rr = () => ((s = (s * 9301 + 49297) % 233280) / 233280); for (let i = 0; i < 1600; i++) { const y = 256 - Math.pow(rr(), 2.2) * 256; g.fillStyle = `rgba(60,50,40,${rr() * 0.5})`; g.fillRect(rr() * 256, y, 1 + rr() * 3, 1 + rr() * 2); }
        for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(110,95,80,0.18)"; g.fillRect(rr() * 256, 120 + rr() * 136, 30 + rr() * 60, 3 + rr() * 6); } });
      const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, envMapIntensity: 0.5 }); m.normalMap = (snowMat() as THREE.MeshStandardMaterial).normalMap; return m; });
    for (const side of [-1, 1]) { let z = ROAD_Z[0]; while (z > ROAD_Z[1]) { let z1 = z - (8 + r() * 18);
        const blocked = (zz: number) => inCross(zz, 4) || inGap(zz, side) || (side < 0 && zz < 24 && zz > -40 && false);
        if (blocked(z) ) { z -= 1; continue; } while (z1 < z - 2 && [z1, (z + z1) / 2].some(blocked)) z1 += 1;
        if (z - z1 > 2) S.add(snowbank(side * 5.25, z, z1, bankM, r() * 100, side)); z = z1 - (1.2 + r() * 2.5); } }
  }
  // ---- street furniture
  const F = new THREE.Group(); F.name = "furn"; S.add(F);
  for (let z = 44; z > -205; z -= 22) for (const sd of [-1, 1]) { const lz = z + (sd > 0 ? 11 : 0); if (inCross(lz, 3) || inGap(lz, sd)) continue; detail(ph(F, "street_lamp_01", sd * 5.55, SW_Y, lz, { ry: sd > 0 ? Math.PI : 0 }), 60); detailFar(lampProxy(F, sd * 5.55, lz), 60);
    if (!spring) addMesh(F, snowCap(0.42, 0.42, 0.06, lz), snowMat(), sd * 5.55, SW_Y + 3.86, lz, false); }
  // utility poles + cables along the left kerb line (x = -5.9), every ~34 m, skipping crossings; spans cross the cross streets
  const wires: THREE.Curve<THREE.Vector3>[] = []; const poles: THREE.Vector3[] = [];
  for (let z = 70; z > -215; z -= 34) { let zz = z; if (inCross(zz, 2)) zz -= o.crossW; poles.push(new THREE.Vector3(-6.0, SW_Y, zz)); }
  const PS = 1.55;  // kit scale (pole_large 7 m -> 10.9 m, 0.22 m dia)
  poles.forEach((p, i) => { const G = new THREE.Group(); G.position.copy(p); G.rotation.y = Math.PI / 2; G.scale.setScalar(PS); F.add(G);
    phPart(G, "modular_electricity_poles", "pole_large", 0, 0, 0); phPart(G, "modular_electricity_poles", "cap", 0, 6.9, 0);
    phPart(G, "modular_electricity_poles", "connection_large_01", 0, 6.4, 0); phPart(G, "modular_electricity_poles", "insulators_large", 0, 6.4, 0);
    phPart(G, "modular_electricity_poles", "support_large_01", 0, 5.5, 0);
    if (i % 3 === 1) phPart(G, "modular_electricity_poles", "transformer_01", 0, 4.4, 0);
    phPart(G, "modular_electricity_poles", "connection_single_01", 0, 5.0, 0); phPart(G, "modular_electricity_poles", "ring_large", 0, 0.02, 0);
    // pole tag
    bx(G, 0.08, 0.12, 0.005, paint("#d8b21e"), 0, 1.7, 0.075, false); });
  const wireM = cm("wire", () => new THREE.MeshStandardMaterial({ color: "#1a1a1a", roughness: 0.6 }));
  for (let i = 0; i < poles.length - 1; i++) { const a = poles[i], b = poles[i + 1];
    for (const off of [-0.85, -0.42, 0.42, 0.85]) { const pa = new THREE.Vector3(a.x + off * PS * 0.62, a.y + 6.42 * PS + 0.12, a.z), pb = new THREE.Vector3(b.x + off * PS * 0.62, b.y + 6.42 * PS + 0.12, b.z);
      const mid = pa.clone().lerp(pb, 0.5); mid.y -= 0.012 * pa.distanceTo(pb) + 0.25; const c = new THREE.QuadraticBezierCurve3(pa, mid, pb); wires.push(c); addMesh(F, new THREE.TubeGeometry(c, 24, 0.012, 5), wireM, 0, 0, 0, false); }
    const pa = new THREE.Vector3(a.x, a.y + 5.0 * PS, a.z), pb = new THREE.Vector3(b.x, b.y + 5.0 * PS, b.z), mid = pa.clone().lerp(pb, 0.5); mid.y -= 0.6; const c = new THREE.QuadraticBezierCurve3(pa, mid, pb); wires.push(c); addMesh(F, new THREE.TubeGeometry(c, 24, 0.02, 6), wireM, 0, 0, 0, false); }
  // service drops from the poles to some buildings on the left (to a wall bracket under the crown)
  for (const b of o.buildings) if (b.side < 0 && r() < 0.5) { const p = poles.reduce((q, s) => (Math.abs(s.z - b.z) < Math.abs(q.z - b.z) ? s : q)); if (Math.abs(p.z - b.z) > 14) continue;
    const pa = new THREE.Vector3(p.x, p.y + 5.0 * PS, p.z), pb = new THREE.Vector3(-9.05, Math.min(b.h - 0.8, 7.5) + SW_Y, b.z + (r() - 0.5) * 3); const mid = pa.clone().lerp(pb, 0.5); mid.y -= 0.35; addMesh(F, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(pa, mid, pb), 16, 0.009, 4), wireM, 0, 0, 0, false);
    bx(F, 0.06, 0.12, 0.2, steel("#555"), -9.02, pb.y, pb.z); }
  // traffic signals + street-name posts at both intersections
  o.cross.forEach((c, ci) => { const name = CROSS_NAMES[ci] ?? "ELM ST", hw = o.crossW / 2;
    trafficSignal(F, 5.7, c + hw + 0.6, -Math.PI / 2 + Math.PI, 5.2, name, "r"); trafficSignal(F, -5.7, c - hw - 0.6, -Math.PI / 2 + 0, 5.2, name, "r");
    trafficSignal(F, -5.9, c + hw + 0.4, Math.PI / 2 + Math.PI / 2, 4.2, "THEGEOCIST LANE", "g"); trafficSignal(F, 5.9, c - hw - 0.4, -Math.PI / 2 - Math.PI / 2, 4.2, "THEGEOCIST LANE", "g");
    for (const [sx, sz] of [[1, 1], [-1, -1], [-1, 1], [1, -1]]) if (sx !== sz) nameSign(F, sx * 8.4, c + sz * (hw + 0.6), "THEGEOCIST LANE", name, sx > 0 ? -Math.PI / 2 : Math.PI / 2); });
  // the hero street-name post near the garage (right kerb, by the bank sign sightline), facing up the street
  nameSign(F, 6.0, -22.6, "THEGEOCIST LANE", "RON'S GARAGE  →", Math.PI);
  const furn: [string, number, number, number][] = [["fire_hydrant", 5.75, 4, 0], ["fire_hydrant", -5.75, -27, 1.2], ["fire_hydrant", 5.75, -80, 0.4], ["fire_hydrant", -5.75, -128, 2],
    ["metal_trash_can", -5.9, 9, 0.4], ["metal_trash_can", 5.9, -19.5, 1.2], ["metal_trash_can", -5.9, -46, 2], ["metal_trash_can", 5.9, -98, 0.7], ["metal_trash_can", -5.9, 30, 1.0],
    ["painted_wooden_bench", -8.55, 2.5, Math.PI / 2], ["painted_wooden_bench", 8.5, -16.5, -Math.PI / 2], ["painted_wooden_bench", -8.55, -60, Math.PI / 2], ["painted_wooden_bench", 8.5, 24, -Math.PI / 2],
    ["planter_box_01", -8.6, 6.2, Math.PI / 2], ["planter_box_02", 8.6, 21, Math.PI / 2], ["planter_box_01", -8.6, -12.5, Math.PI / 2], ["planter_box_02", 8.6, -104, Math.PI / 2],
    ["utility_box_01", 8.55, -20.8, -Math.PI / 2], ["utility_box_02", -8.6, -70, Math.PI / 2], ["trashbag", 8.4, -21.6, 0.3]];
  for (const [n, x, z, ry] of furn) { const g = ph(F, n, x + (n === "fire_hydrant" ? Math.sign(x) * -0.3 * Math.cos(ry) : 0), SW_Y, z, { ry });
    if (n === "metal_trash_can") g.traverse((c) => { if (c.name.includes("_rust")) c.visible = false; });
    if (n === "metal_trash_can") g.position.x -= 0.5 * Math.cos(ry);
    if (!spring && n !== "trashbag") { const sz = n === "painted_wooden_bench" ? [1.1, 0.42] : n.startsWith("planter") ? [0.85, 0.35] : n === "metal_trash_can" ? [0.5, 0.5] : [0.3, 0.3]; const yy = n === "painted_wooden_bench" ? 0.47 : n.startsWith("planter") ? 0.42 : n === "metal_trash_can" ? 0.92 : n.startsWith("utility") ? 1.12 : 0.8;
      const sc = addMesh(F, snowCap(sz[0], sz[1], 0.06, z), snowMat(), x, SW_Y + yy, z, false); sc.rotation.y = ry; } }
  for (let z = 32; z > -70; z -= 6.2) { if (inCross(z, 2) || (z < -24 && z > -40)) continue; meter(F, -5.55, z, Math.PI / 2); }
  bikeRack(F, 8.4, 12, Math.PI / 2); bikeRack(F, -8.4, -100, Math.PI / 2);
  newsBox(F, -8.5, 13.2, Math.PI / 2, "#b3141c", "THE DAILY FROST"); newsBox(F, -8.5, 14.0, Math.PI / 2, "#1d4f8a", "VALLEY TIMES"); mailbox(F, 8.5, 1.0, -Math.PI / 2);
  for (const z of [12, -36, -88, -150]) ph(F, "water_manhole_cover", 1.3, 0.024, z, { ry: z });
  // street trees in grates (bare in winter, blossom in spring; the winter street also holds hidden blossom twins for the spring shot)
  const trees: StreetOut["trees"] = { winter: [], spring: [] };
  for (let z = 26, k = 0; z > -200; z -= 16, k++) { const sd = k % 2 ? 1 : -1; if (inCross(z, 3) || inGap(z, sd) || (sd > 0 && z < -24 && z > -54)) continue; treeGrate(F, sd * 6.1, z);
    const t = bareTree(k * 7 + 3, 5.5 + (k % 3) * 0.6, spring ? "blossom" : "winter"); t.position.set(sd * 6.1, SW_Y, z); F.add(t); (spring ? trees.spring : trees.winter).push(t);
    if (!spring) { const b = bareTree(k * 7 + 3, 5.5 + (k % 3) * 0.6, "blossom"); b.position.copy(t.position); b.visible = false; F.add(b); trees.spring.push(b); } }
  return { wires, update: undefined, trees };
}

/** Road strip along x (cross streets). */
function roadStrip(len: number, w: number) { const g = new THREE.PlaneGeometry(len, w); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len, uv.getY(i) * w); return g; }
/** A plowed snowbank: lumpy mound against the kerb (x = side * 5.25), tapering at its ends; dirty at the road side. */
function snowbank(x: number, z0: number, z1: number, m: THREE.Material, seed: number, side: number) {
  const L = z0 - z1, nz = Math.max(4, Math.ceil(L * 3)), g = new THREE.PlaneGeometry(1.5, L, 14, nz); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.75, w = p.getZ(i), t = 1 - Math.abs(w) / (L / 2);
    const n = Math.sin(w * 0.9 + seed) * 0.5 + Math.sin(w * 2.3 + u * 1.5 + seed * 3) * 0.25 + Math.sin(w * 6.1 - u * 4) * 0.08;
    const end = Math.min(1, t * L / 1.6), prof = Math.max(0, 1 - Math.pow(Math.abs(u + 0.1 * side), 2)) ** 0.75;
    p.setY(i, Math.max(0, prof * end * (0.62 + 0.16 * n)) - 0.02); p.setX(i, p.getX(i) + n * 0.06);
    uv.setXY(i, w / 2, Math.min(1, Math.max(0, p.getY(i) / 0.7)) * 0.9 + (side * p.getX(i) > 0 ? 0.1 : 0)); }
  g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.position.set(x, 0.02, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; o.userData.noInk = true; return o;
}
void text3d;
