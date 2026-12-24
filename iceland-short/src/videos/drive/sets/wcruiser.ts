// Sheriff Dale's cruiser (shots 12-17): the real Tesla body from realcars.ts (CC BY 4.0, Cyberbotics/Webots) dressed as a
// fictional COUNTY SHERIFF car. No real agency, brand or logo: the Tesla "T" badges in the atlases are painted out.
//
//   preloadCruiser()                    call at module load (queues the car GLBs, Dale's driver card, the visor photo)
//   makeCruiser(opts) -> THREE.Group    the car, built at the origin in car space (+x front, +z right, y up, ground y 0);
//                                       place it like any real car (rotation.y = PI/2 heads -z). The group IS the
//                                       makeRealCar group, so poseRealCar(cruiser, steer, roll) turns the front wheels,
//                                       spins all four and turns the steering wheel (with Dale's hands when he drives).
//   setCruiser(car, state)              per frame: lightbar, A-pillar spotlight, headlights, tail lights, cabin glow,
//                                       the dash tire icon, the visor pin, antenna sway. See CruiserState.
//   makeEvidenceBag() -> THREE.Group    a clear EVIDENCE bag; add the gauge (another owner's prop) to bag.userData.inside.
//
// Car-space anchors on car.userData (THREE.Vector3 unless noted):
//   exhaust      tail-pipe tip (rear left, under the bumper); exhaustDir = THREE.Vector3 (-1, 0, 0)
//   seatAnchor   Object3D on the passenger seat cushion (x forward, y up): add the evidence bag here
//   spotLens     the spotlight lens centre (world position changes with yaw/pitch: use getWorldPosition on spotHead)
//   spotHead     Object3D at the lens, aimed along its +x
//   visorFace    Object3D on the lowered driver visor's photo face (for close-ups / framing)
//   dashIcon     Object3D at the amber tire icon on the centre screen
//   barTop       top centre of the lightbar
//   driverEye    where Dale's eyes are (driver card head + 0.04 y)
import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { staticFile } from "remotion";
import { makeRealCar, preloadRealCars, preloadDriver } from "../realcars";
import { ctex, fit, LAT } from "../kit";

const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
let ronImg: HTMLImageElement | null = null, asked = false;
export function preloadCruiser() {
  preloadRealCars();
  for (const f of ["", "m_angry", "m_shock", "blink", "m_worried"]) preloadDriver("dale", f);
  if (asked) return; asked = true;
  PRE.push(new Promise<void>((res) => { const im = new Image(); im.onload = () => { ronImg = im; res(); }; im.onerror = () => res(); im.src = staticFile("winter/cast/ron_m_smirk.png"); }));
}

// ---------------------------------------------------------------- materials
const M = (c: string, rough = 0.6, metal = 0, env = 0.8) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, envMapIntensity: env }); m.userData.noInk = true; return m; };
const chrome = M("#d9dde2", 0.12, 1, 1.3), alu = M("#2a2d31", 0.38, 0.75), blackPlastic = M("#16171a", 0.55, 0), rubber = M("#0e0e10", 0.9, 0);
const steel = M("#1b1c1f", 0.42, 0.65), satin = M("#8b9096", 0.3, 0.9);
const mesh = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; o.userData.noInk = true; p.add(o); return o; };
const tube = (pts: [number, number, number][], r: number, seg = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.2), seg, r, 12, false);
/** rounded-rectangle shape (for extrusions) */
function rr(w: number, h: number, r: number, cx = 0, cy = 0) {
  const s = new THREE.Shape(), x = cx - w / 2, y = cy - h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
/** extrude a shape drawn in (x, y) along +z by depth, centred on z */
function ext(s: THREE.Shape, depth: number, bevel = 0.004, curveSegments = 8) {
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments });
  g.translate(0, 0, -depth / 2); return g;
}

// ---------------------------------------------------------------- atlases without the brand badges
type Img = CanvasImageSource & { width: number; height: number };
const atlasCache = new Map<string, { map: THREE.CanvasTexture; tail?: THREE.CanvasTexture }>();
/** copy a car atlas, paint over the badge spots (u, v, radius in 0..1, fill colour), optionally build a tail-lamp emissive map */
function cleanAtlas(src: THREE.Texture, key: string, spots: [number, number, number, string][], tail: boolean) {
  const hit = atlasCache.get(key); if (hit) return hit;
  const img = src.image as Img, c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(img, 0, 0);
  for (const [u, v, r, col] of spots) { g.fillStyle = col; g.beginPath(); g.arc(u * c.width, v * c.height, r * c.width, 0, Math.PI * 2); g.fill(); }
  const mk = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = src.wrapS; t.wrapT = src.wrapT; return t; };
  const out: { map: THREE.CanvasTexture; tail?: THREE.CanvasTexture } = { map: mk(c) };
  if (tail) {   // cabin atlas: the green-dyed headliner / pillar areas become warm grey felt (keep the luma so the seams stay)
    const d0 = g.getImageData(0, 0, c.width, c.height), b = d0.data;
    for (let i = 0; i < b.length; i += 4) { const R = b[i], G = b[i + 1], B = b[i + 2]; if (R > 140 && G < 60 && B < 70) continue;   // tail-lamp lens (becomes the emissive mask)
      if (R > G + 14 && B > G - 10 && R > 70) { const l = (R + G + B) / 3, k = 0.34 + l / 255 * 0.5; b[i] = 52 * k * 1.6; b[i + 1] = 53 * k * 1.6; b[i + 2] = 56 * k * 1.6; continue; }   // pink / magenta cast -> dark grey-black trim
      if (G >= R - 6 && G > B + 12) { const l = (R + G + B) / 3, k = Math.min(1.25, 0.55 + l / 255); b[i] = Math.min(255, 196 * k); b[i + 1] = Math.min(255, 186 * k); b[i + 2] = Math.min(255, 168 * k); } }
    g.putImageData(d0, 0, 0); out.map.needsUpdate = true;
  }
  if (tail) {   // the red lens areas (fixTeslaLights already turned the atlas' blue lamp areas red) -> emissive mask
    const e = document.createElement("canvas"); e.width = c.width; e.height = c.height; const eg = e.getContext("2d")!; const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const red = a[i] > 140 && a[i + 1] < 60 && a[i + 2] < 70; a[i] = red ? 255 : 0; a[i + 1] = red ? 40 : 0; a[i + 2] = red ? 30 : 0; a[i + 3] = 255; }
    eg.putImageData(d, 0, 0); out.tail = mk(e);
  }
  atlasCache.set(key, out); return out;
}

// ---------------------------------------------------------------- printed textures
function star(g: CanvasRenderingContext2D, cx: number, cy: number, R: number, fill = "#d8a92c") {   // a six-point sheriff star with ball tips
  const pts: [number, number][] = []; for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 6, r = k % 2 ? R * 0.5 : R; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  g.lineJoin = "round"; g.fillStyle = fill; g.strokeStyle = "#141414"; g.lineWidth = R * 0.07;
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke();
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 3; g.beginPath(); g.arc(cx + Math.cos(a) * R * 1.02, cy + Math.sin(a) * R * 1.02, R * 0.11, 0, Math.PI * 2); g.fill(); g.stroke(); }
  const gr = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); gr.addColorStop(0, "rgba(255,255,255,0.35)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,0,0,0.18)");
  g.fillStyle = gr; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
  g.strokeStyle = "#141414"; g.lineWidth = R * 0.04; g.beginPath(); g.arc(cx, cy, R * 0.36, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#141414"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "COUNTY", cx, cy - R * 0.02, R * 0.16, R * 0.62, LAT, "900");
}
/** door livery (user-approved): the sheriff star on the front door, COUNTY SHERIFF across both doors, a gold pinstripe;
 *  front = which end of the canvas is the car's front */
const sideTex = (front: "left" | "right") => ctex("cr_side" + front, 2048, 512, (g) => {
  g.clearRect(0, 0, 2048, 512);
  const sx = front === "left" ? 230 : 2048 - 230, tx = front === "left" ? 1220 : 830;
  star(g, sx, 250, 175);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.font = `900 120px ${LAT}`; g.strokeStyle = "#d8a92c"; g.lineWidth = 14; g.strokeText("COUNTY", tx, 170);
  g.fillStyle = "#121315"; g.fillText("COUNTY", tx, 170);
  g.font = `900 210px ${LAT}`; g.lineWidth = 18; g.strokeText("SHERIFF", tx, 340); g.fillText("SHERIFF", tx, 340);
  g.fillStyle = "#d8a92c"; g.fillRect(front === "left" ? 440 : 40, 462, 1568, 18); g.fillStyle = "#121315"; g.fillRect(front === "left" ? 440 : 40, 486, 1568, 8);
});
/** a round enamel badge (replaces the real maker badges on the nose, trunk and steering wheel) */
const badgeTex = () => ctex("cr_badge", 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512); const gr = g.createRadialGradient(200, 180, 20, 256, 256, 250); gr.addColorStop(0, "#f2f4f6"); gr.addColorStop(1, "#8d949c");
  g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 250, 0, Math.PI * 2); g.fill(); g.fillStyle = "#16233f"; g.beginPath(); g.arc(256, 256, 220, 0, Math.PI * 2); g.fill();
  star(g, 256, 262, 150);
});
const unitTex = () => ctex("cr_unit", 512, 256, (g) => { g.clearRect(0, 0, 512, 256); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 200px ${LAT}`; g.lineJoin = "round"; g.strokeStyle = "#d8a92c"; g.lineWidth = 12; g.strokeText("07", 256, 136); g.fillStyle = "#f4f4f1"; g.fillText("07", 256, 136); });
const trunkTex = () => ctex("cr_trunk", 1024, 256, (g) => { g.clearRect(0, 0, 1024, 256); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = `900 190px ${LAT}`; g.strokeStyle = "#d8a92c"; g.lineWidth = 12; g.strokeText("SHERIFF", 512, 136); g.fillStyle = "#f4f4f1"; g.fillText("SHERIFF", 512, 136); });
const plateTex = () => ctex("cr_plate", 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#f7f6f0"); gr.addColorStop(1, "#e4e2d8"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#1c3c74"; g.fillRect(0, 0, 1024, 92); g.fillStyle = "#f4f2ea"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "COUNTY  OFFICIAL", 512, 50, 62, 900, LAT, "800");
  g.fillStyle = "#1a2f5c"; g.font = `800 250px ${LAT}`; g.fillText("SHF 107", 512, 286); g.fillStyle = "#b3141c"; fit(g, "SHERIFF", 512, 452, 64, 600, LAT, "900");
  for (const x of [80, 944]) { g.fillStyle = "#9aa0a7"; g.beginPath(); g.arc(x, 50, 16, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = "#1c3c74"; g.lineWidth = 14; g.strokeRect(7, 7, 1010, 498);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(80,70,60,${Math.random() * 0.05})`; g.fillRect(Math.random() * 1024, 300 + Math.random() * 212, 3, 2); }   // road grime low on the plate
});
const radioTex = () => ctex("cr_radio", 1024, 512, (g) => {
  g.fillStyle = "#1b1c1f"; g.fillRect(0, 0, 1024, 512);
  // top: the radio head (display + knobs), bottom: the siren / lightbar controller (labelled rocker buttons)
  g.fillStyle = "#0c0d0e"; g.fillRect(40, 30, 944, 200); g.fillStyle = "#1e2a12"; g.fillRect(250, 60, 520, 130);
  g.fillStyle = "#b8f05a"; g.textAlign = "left"; g.textBaseline = "middle"; g.font = `700 58px "DejaVu Sans Mono", monospace`; g.fillText("CH 3  CNTY DISP", 270, 105); g.font = `700 40px "DejaVu Sans Mono", monospace`; g.fillText("TX  ---  RX ■■■□", 270, 160);
  for (const x of [130, 890]) { g.fillStyle = "#2c2e32"; g.beginPath(); g.arc(x, 130, 62, 0, Math.PI * 2); g.fill(); g.fillStyle = "#45484d"; g.beginPath(); g.arc(x, 130, 44, 0, Math.PI * 2); g.fill(); g.fillStyle = "#c9ced6"; g.fillRect(x - 4, 82, 8, 30); }
  const lab = ["LIGHTS", "WAIL", "YELP", "HORN", "TAKEDN", "ALLEY", "SPOT", "AUX"];
  lab.forEach((t, i) => { const x = 60 + (i % 4) * 230, y = 270 + Math.floor(i / 4) * 115; g.fillStyle = "#2a2c30"; g.fillRect(x, y, 200, 92); g.fillStyle = i === 0 ? "#d23a2e" : "#3a3d42"; g.fillRect(x + 8, y + 8, 184, 26);
    g.fillStyle = "#e9eaec"; g.textAlign = "center"; fit(g, t, x + 100, y + 62, 34, 180, LAT, "800"); });
});
/** the laptop screen: a fictional records terminal (no real software) */
const laptopTex = () => ctex("cr_laptop", 1024, 640, (g) => {
  g.fillStyle = "#0e1c2e"; g.fillRect(0, 0, 1024, 640); g.fillStyle = "#1d3a5e"; g.fillRect(0, 0, 1024, 70);
  g.fillStyle = "#e8eef6"; g.textAlign = "left"; g.textBaseline = "middle"; g.font = `800 40px ${LAT}`; g.fillText("COUNTY RECORDS · UNIT 07", 30, 36);
  g.fillStyle = "#243e5f"; g.fillRect(30, 100, 600, 500); g.fillStyle = "#9fc1e6"; g.font = `700 34px "DejaVu Sans Mono", monospace`;
  ["INCIDENT  #A-1142", "TYPE      TIRE ALERTS", "COUNT     212 VEHICLES", "SUSPECT   UNKNOWN", "NOTES     ALL AT NIGHT?", "          CHECK GARAGE"].forEach((t, i) => g.fillText(t, 50, 150 + i * 70));
  g.fillStyle = "#2d4f78"; g.fillRect(660, 100, 330, 240); g.fillStyle = "#d8a92c"; g.font = `900 120px ${LAT}`; g.textAlign = "center"; g.fillText("?", 825, 225);
  g.fillStyle = "#c0392b"; g.fillRect(660, 370, 330, 80); g.fillStyle = "#fff"; fit(g, "OPEN CASE", 825, 410, 44, 300, LAT, "900");
});
/** the centre touch screen: a fictional cruiser UI, with or without the amber tire-pressure icon */
const screenTex = (icon: boolean) => ctex("cr_screen" + icon, 1024, 640, (g) => {
  g.fillStyle = "#0b0d10"; g.fillRect(0, 0, 1024, 640);
  g.fillStyle = "#1a2230"; g.fillRect(420, 0, 604, 640);   // map pane
  g.strokeStyle = "#33435c"; g.lineWidth = 10; for (const [a, b, c, d] of [[420, 120, 1024, 200], [600, 0, 680, 640], [420, 470, 1024, 420], [860, 0, 820, 640]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  g.fillStyle = "#3b8cff"; g.beginPath(); g.moveTo(700, 300); g.lineTo(684, 340); g.lineTo(700, 330); g.lineTo(716, 340); g.closePath(); g.fill();
  g.fillStyle = "#cfd6df"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 150px ${LAT}`; g.fillText("0", 200, 150); g.font = `700 40px ${LAT}`; g.fillText("MPH", 200, 240);
  g.font = `800 52px ${LAT}`; g.fillStyle = "#8ea0b5"; g.fillText("P", 120, 330); g.fillStyle = "#e9eef5"; g.fillText("R  N  D", 250, 330);
  g.fillStyle = "#e9eef5"; g.font = `700 34px ${LAT}`; g.fillText("-6°F", 200, 590);
  if (icon) {   // the TPMS symbol: a tyre cross-section in a horseshoe with an exclamation mark, ISO-style, amber
    const cx = 210, cy = 445, A = "#ffb21a"; g.strokeStyle = A; g.fillStyle = A; g.lineWidth = 16; g.lineCap = "round";
    g.beginPath(); g.arc(cx, cy - 6, 78, Math.PI * 0.78, Math.PI * 2.22); g.stroke();
    g.beginPath(); g.moveTo(cx - 80, cy + 58); g.lineTo(cx + 80, cy + 58); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 60, cy + 58); g.lineTo(cx + s * 52, cy + 78); g.stroke(); }
    g.fillRect(cx - 9, cy - 54, 18, 66); g.beginPath(); g.arc(cx, cy + 34, 11, 0, Math.PI * 2); g.fill();
  }
});
const photoTex = (kind: string) => ctex("cr_photo_" + kind, 256, 300, (g) => {
  g.fillStyle = "#f3efe6"; g.fillRect(0, 0, 256, 300);   // polaroid border
  const gx = 16, gy = 16, gw = 224, gh = 210;
  if (kind === "ron") {
    const gr = g.createLinearGradient(0, gy, 0, gy + gh); gr.addColorStop(0, "#5a6b80"); gr.addColorStop(1, "#2c3440"); g.fillStyle = gr; g.fillRect(gx, gy, gw, gh);
    if (ronImg) g.drawImage(ronImg, 180, 40, 540, 640, gx + 10, gy + 4, gw - 20, gh + 30);
    g.fillStyle = "#f3efe6"; g.fillRect(0, gy + gh, 256, 300 - gy - gh);
    g.fillStyle = "#2a2a2a"; g.font = `italic 700 34px "DejaVu Sans", sans-serif`; g.textAlign = "center"; g.fillText("RON ??", 128, 268);
  } else if (kind === "sketch") {   // pencil sketch on lined paper: a hooded figure with a knife under a crescent moon
    g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, 256, 300); g.strokeStyle = "rgba(90,130,200,0.35)"; g.lineWidth = 2; for (let y = 30; y < 300; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    g.strokeStyle = "#2b2b30"; g.lineWidth = 4; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.arc(200, 50, 26, Math.PI * 0.55, Math.PI * 1.65); g.arc(212, 44, 20, Math.PI * 1.5, Math.PI * 0.62, true); g.stroke();   // crescent
    g.beginPath(); g.moveTo(100, 80); g.quadraticCurveTo(140, 60, 160, 100); g.lineTo(170, 160); g.quadraticCurveTo(178, 250, 190, 280); g.lineTo(60, 280); g.quadraticCurveTo(70, 220, 80, 160); g.lineTo(84, 110); g.quadraticCurveTo(88, 86, 100, 80); g.stroke();   // hood + cloak
    g.fillStyle = "#2b2b30"; g.beginPath(); g.ellipse(124, 120, 22, 26, 0, 0, Math.PI * 2); g.fill();   // face in shadow
    g.fillStyle = "#fbf8ee"; for (const x of [116, 132]) { g.beginPath(); g.arc(x, 118, 3.5, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.moveTo(170, 190); g.lineTo(214, 160); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(166, 194); g.lineTo(176, 186); g.stroke();   // knife
    g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(70 + i * 9, 270); g.lineTo(80 + i * 9, 240); g.stroke(); }   // hatching
    g.fillStyle = "#b3141c"; g.font = `italic 900 30px "DejaVu Sans", sans-serif`; g.textAlign = "center"; g.fillText("WHO?", 60, 50);
  } else {   // a close photo of a tyre on snow, with a marker circle and a scrawled label
    const gr = g.createLinearGradient(0, gy, 0, gy + gh); gr.addColorStop(0, "#dfe6ee"); gr.addColorStop(1, "#b9c4cf"); g.fillStyle = gr; g.fillRect(gx, gy, gw, gh);
    const cx = 128, cy = 120, k = kind === "t2" ? 0.9 : 1; g.fillStyle = "#1c1c1e"; g.beginPath(); g.arc(cx, cy, 86 * k, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#8a9099"; g.beginPath(); g.arc(cx, cy, 48 * k, 0, Math.PI * 2); g.fill(); g.fillStyle = "#5b6068"; for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.beginPath(); g.ellipse(cx + Math.cos(a) * 26 * k, cy + Math.sin(a) * 26 * k, 9 * k, 16 * k, a, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = "#d21a1a"; g.lineWidth = 6; g.beginPath(); g.ellipse(cx + 54, cy + 50, 34, 26, 0.3, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#f3efe6"; g.fillRect(0, gy + gh, 256, 300 - gy - gh); g.fillStyle = "#2a2a2a"; g.font = `italic 700 30px "DejaVu Sans", sans-serif`; g.textAlign = "center"; g.fillText(kind === "t1" ? "MAIN ST" : kind === "t2" ? "LOT B" : "2AM?", 128, 268);
  }
});
const feltTex = () => ctex("cr_felt", 256, 256, (g, r) => { g.fillStyle = "#d8d6d2"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,58,55" : "255,255,255"},${0.04 + r() * 0.06})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1); } });
const bagTex = () => ctex("cr_bag", 512, 640, (g) => {
  g.clearRect(0, 0, 512, 640);
  g.fillStyle = "rgba(200,20,24,0.95)"; g.fillRect(0, 0, 512, 120); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "EVIDENCE", 256, 64, 96, 470, LAT, "900");
  g.fillStyle = "rgba(255,255,255,0.92)"; g.fillRect(24, 140, 464, 150); g.strokeStyle = "rgba(200,20,24,0.9)"; g.lineWidth = 3;
  ["CASE #  A-1142", "ITEM    GAUGE (RON)", "BY      SHERIFF DALE"].forEach((t, i) => { g.beginPath(); g.moveTo(40, 190 + i * 44); g.lineTo(470, 190 + i * 44); g.stroke(); g.fillStyle = "#1b1b1f"; g.textAlign = "left"; g.font = `700 28px "DejaVu Sans Mono", monospace`; g.fillText(t, 44, 174 + i * 44); });
  g.fillStyle = "rgba(200,20,24,0.9)"; g.fillRect(0, 600, 512, 40);
});

// ---------------------------------------------------------------- parts
type Bar = { led: THREE.MeshStandardMaterial[]; lens: THREE.MeshPhysicalMaterial[]; lights: THREE.PointLight[] };
/** roof lightbar: black aluminium base, red | clear | blue polycarbonate domes, LED heads on chrome reflectors, feet + door-jamb hooks */
function lightbar(car: THREE.Group, x: number, y: number): Bar {
  const G = new THREE.Group(); G.position.set(x, y, 0); car.add(G);
  const L = 1.18, D = 0.27;
  mesh(G, ext(rr(D, 0.034, 0.012), L, 0.006), alu, 0, 0.017, 0);                     // base extrusion
  mesh(G, ext(rr(D - 0.02, 0.008, 0.003), L - 0.02, 0.002), blackPlastic, 0, 0.038, 0); // gasket
  // feet on the roof rails + hook straps over the door frames into the jamb
  for (const s of [-1, 1]) {
    mesh(G, ext(rr(0.2, 0.03, 0.008), 0.07, 0.004), blackPlastic, 0, -0.012, s * 0.46);
    mesh(G, ext(rr(0.21, 0.008, 0.003), 0.08, 0.002), rubber, 0, -0.03, s * 0.46);
    mesh(G, tube([[0.06, -0.01, s * 0.5], [0.06, -0.025, s * 0.62], [0.06, -0.075, s * 0.71], [0.06, -0.16, s * 0.745]], 0.006, 16), steel);
    mesh(G, tube([[-0.06, -0.01, s * 0.5], [-0.06, -0.03, s * 0.62], [-0.06, -0.085, s * 0.7], [-0.06, -0.17, s * 0.73]], 0.006, 16), steel);
  }
  // domes: a rounded profile extruded along z, one per section
  const dome = new THREE.Shape(); { const w = D / 2 - 0.006, h = 0.065, r = 0.03; dome.moveTo(-w, 0); dome.lineTo(w, 0); dome.lineTo(w, h - r); dome.quadraticCurveTo(w, h, w - r, h); dome.lineTo(-w + r, h); dome.quadraticCurveTo(-w, h, -w, h - r); dome.closePath(); }
  const lensM = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.62, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5, depthWrite: false, emissive: new THREE.Color(c), emissiveIntensity: 0, side: THREE.DoubleSide });
  const lens = [lensM("#d41820"), lensM("#e8eef4"), lensM("#1c48e0")];
  const secs: [number, number][] = [[-L / 2 + 0.01, -0.07], [-0.07, 0.07], [0.07, L / 2 - 0.01]];
  secs.forEach(([a, b], i) => { const m = mesh(G, ext(dome, b - a - (i === 1 ? 0.004 : 0.012), i === 1 ? 0.002 : 0.01, 10), lens[i], 0, 0.042, (a + b) / 2, false); m.renderOrder = 5; });
  for (const z of [-0.07, 0.07]) mesh(G, new THREE.BoxGeometry(D - 0.004, 0.066, 0.006), blackPlastic, 0, 0.075, z);   // section dividers
  // LED heads: chrome reflector + three emissive dies, facing front and back, plus angled corner heads
  const ledM = (c: string) => new THREE.MeshStandardMaterial({ color: "#2a2a2a", emissive: new THREE.Color(c), emissiveIntensity: 0, roughness: 0.3, metalness: 0.2 });
  const led = [ledM("#ff2a1e"), ledM("#ff2a1e"), ledM("#ffffff"), ledM("#2a5cff"), ledM("#2a5cff")];   // red outer, red inner, white takedown, blue inner, blue outer
  const refl: THREE.BufferGeometry[] = [], dies: THREE.BufferGeometry[][] = [[], [], [], [], []];
  const head = (zc: number, face: number, grp: number, yaw = 0) => {
    const r = new THREE.BoxGeometry(0.008, 0.034, 0.07); const m4 = new THREE.Matrix4().makeRotationY(yaw).setPosition(face * 0.095, 0.072, zc); r.applyMatrix4(m4); refl.push(r);
    for (let k = -1; k <= 1; k++) { const d = new THREE.BoxGeometry(0.006, 0.014, 0.014); d.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw).setPosition(face * 0.099, 0.072, zc + k * 0.021)); dies[grp].push(d); }
  };
  for (const face of [-1, 1]) {
    for (const zc of [-0.53, -0.44, -0.35]) head(zc, face, 0); for (const zc of [-0.25, -0.16]) head(zc, face, 1);
    head(0, face, 2);
    for (const zc of [0.16, 0.25]) head(zc, face, 3); for (const zc of [0.35, 0.44, 0.53]) head(zc, face, 4);
  }
  mesh(G, mergeGeometries(refl)!, chrome, 0, 0, 0, false);
  dies.forEach((list, i) => mesh(G, mergeGeometries(list)!, led[i], 0, 0, 0, false));
  // light it throws (red left, blue right), off by default
  const lights = [new THREE.PointLight("#ff2a1e", 0, 14, 1.6), new THREE.PointLight("#2a5cff", 0, 14, 1.6)];
  lights[0].position.set(0, 0.12, -0.95); lights[1].position.set(0, 0.12, 0.95); G.add(...lights);
  return { led, lens, lights };
}

type Spot = { yaw: THREE.Group; pitch: THREE.Group; light: THREE.SpotLight; cone: THREE.Mesh; lens: THREE.MeshStandardMaterial; handle: THREE.Group };
/** A-pillar spotlight: chrome lamp head on a fork, pivoting on a shaft through the pillar; a real SpotLight + a soft
 *  visible beam (additive cone, brighter on its axis and near the lamp) */
function spotlight(car: THREE.Group, p: THREE.Vector3): Spot {
  const base = new THREE.Group(); base.position.copy(p); car.add(base);
  mesh(base, new THREE.CylinderGeometry(0.022, 0.026, 0.05, 20), chrome, 0, -0.03, 0);         // pillar boss
  mesh(base, new THREE.CylinderGeometry(0.009, 0.009, 0.16, 12), chrome, 0, -0.1, 0);          // shaft into the cabin
  const yaw = new THREE.Group(); base.add(yaw);
  mesh(yaw, new THREE.CylinderGeometry(0.018, 0.018, 0.02, 16), chrome, 0, 0.003, 0);
  for (const s of [-1, 1]) mesh(yaw, new THREE.BoxGeometry(0.014, 0.07, 0.008), chrome, 0, 0.04, s * 0.06);   // fork arms
  mesh(yaw, new THREE.BoxGeometry(0.014, 0.01, 0.128), chrome, 0, 0.01, 0);
  const pitch = new THREE.Group(); pitch.position.y = 0.07; yaw.add(pitch);
  const hous = new THREE.CylinderGeometry(0.052, 0.046, 0.13, 32); hous.rotateZ(-Math.PI / 2); mesh(pitch, hous, chrome, 0.0, 0, 0);
  const back = new THREE.SphereGeometry(0.046, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); back.rotateZ(Math.PI / 2); mesh(pitch, back, chrome, -0.065, 0, 0);
  const bez = new THREE.TorusGeometry(0.052, 0.007, 10, 36); bez.rotateY(Math.PI / 2); mesh(pitch, bez, chrome, 0.066, 0, 0);
  const lensM = new THREE.MeshStandardMaterial({ color: "#e9eef2", emissive: new THREE.Color("#fff1d6"), emissiveIntensity: 0, roughness: 0.05, metalness: 0.1 });
  const lg = new THREE.CircleGeometry(0.049, 32); lg.rotateY(Math.PI / 2); mesh(pitch, lg, lensM, 0.067, 0, 0, false);
  for (const s of [-1, 1]) { const pin = new THREE.CylinderGeometry(0.008, 0.008, 0.012, 12); pin.rotateX(Math.PI / 2); mesh(pitch, pin, chrome, 0, 0, s * 0.056); }
  const light = new THREE.SpotLight("#fff0d2", 0, 45, 0.16, 0.45, 1.6); light.position.set(0.07, 0, 0); light.castShadow = true; light.shadow.mapSize.set(512, 512); light.shadow.bias = -0.0005; light.shadow.camera.near = 0.3;
  const tgt = new THREE.Object3D(); tgt.position.set(10, 0, 0); pitch.add(light, tgt); light.target = tgt;
  // the visible beam
  const BL = 16, cg = new THREE.ConeGeometry(Math.tan(0.16) * BL, BL, 40, 1, true); cg.rotateZ(Math.PI / 2); cg.translate(BL / 2 + 0.07, 0, 0);
  const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uI: { value: 0 }, uL: { value: BL }, uC: { value: new THREE.Color("#ffe9c4") } },
    vertexShader: "varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float uI; uniform float uL; uniform vec3 uC; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ float d = clamp(vP.x / uL, 0.0, 1.0); float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); float a = uI * f * pow(1.0 - d, 1.6) * smoothstep(0.0, 0.03, d); gl_FragColor = vec4(uC * a, a); }" });
  const cone = new THREE.Mesh(cg, cm); cone.renderOrder = 6; cone.userData.noInk = true; cone.userData.noFloat = true; cone.frustumCulled = false; pitch.add(cone);
  // inside handle (the shaft comes through the pillar: a T-grip by Dale's left hand)
  const handle = new THREE.Group(); handle.position.set(p.x - 0.03, p.y - 0.17, p.z + 0.1); car.add(handle);
  mesh(handle, new THREE.CylinderGeometry(0.008, 0.008, 0.06, 10), chrome, 0, 0.03, 0);
  const grip = new THREE.CylinderGeometry(0.012, 0.012, 0.09, 14); grip.rotateZ(Math.PI / 2); mesh(handle, grip, blackPlastic, 0, 0, 0);
  return { yaw, pitch, light, cone, lens: lensM, handle };
}

/** front push bar: two uprights with ribbed rubber push pads, two cross tubes, frame brackets back under the bumper */
function pushBar(car: THREE.Group, xf: number) {
  const G = new THREE.Group(); car.add(G);
  for (const s of [-1, 1]) {
    mesh(G, tube([[xf, 0.27, s * 0.36], [xf + 0.02, 0.5, s * 0.37], [xf + 0.01, 0.8, s * 0.36], [xf - 0.05, 0.86, s * 0.33]], 0.024, 28), steel);
    mesh(G, ext(rr(0.03, 0.42, 0.012), 0.05, 0.006), rubber, xf + 0.035, 0.56, s * 0.37);           // push pad
    for (let k = 0; k < 9; k++) mesh(G, new THREE.BoxGeometry(0.012, 0.012, 0.054), rubber, xf + 0.052, 0.37 + k * 0.048, s * 0.37, false);   // pad ribs
    mesh(G, tube([[xf, 0.3, s * 0.36], [xf - 0.12, 0.29, s * 0.4], [xf - 0.26, 0.27, s * 0.42]], 0.016, 12), steel);   // bracket to the frame
  }
  for (const y of [0.42, 0.74]) { const c = new THREE.CylinderGeometry(0.02, 0.02, 0.74, 16); c.rotateX(Math.PI / 2); mesh(G, c, steel, xf + 0.012, y, 0); }
  // two small LED warning heads on the top tube (red driver side, blue passenger side)
  const ledR = new THREE.MeshStandardMaterial({ color: "#3a0a0a", emissive: new THREE.Color("#ff2a1e"), emissiveIntensity: 0, roughness: 0.2 });
  const ledB = new THREE.MeshStandardMaterial({ color: "#0a123a", emissive: new THREE.Color("#2a5cff"), emissiveIntensity: 0, roughness: 0.2 });
  for (const [s, m] of [[-1, ledR], [1, ledB]] as [number, THREE.MeshStandardMaterial][]) { mesh(G, ext(rr(0.03, 0.04, 0.008), 0.11, 0.004), blackPlastic, xf + 0.03, 0.74, s * 0.18); mesh(G, new THREE.BoxGeometry(0.004, 0.026, 0.1), m, xf + 0.05, 0.74, s * 0.18, false); }
  return [ledR, ledB];
}

function plate(car: THREE.Group, x: number, y: number, face: number, tilt = 0) {
  const G = new THREE.Group(); G.position.set(x, y, 0); G.rotation.set(0, face > 0 ? Math.PI / 2 : -Math.PI / 2, 0); G.rotateX(tilt); car.add(G);
  mesh(G, ext(rr(0.33, 0.175, 0.012), 0.012, 0.003), blackPlastic, 0, 0, -0.004);                    // frame
  const pm = new THREE.MeshStandardMaterial({ map: plateTex(), bumpMap: plateTex(), bumpScale: 1.5, roughness: 0.42, metalness: 0.3, envMapIntensity: 0.9 });
  const pg = new THREE.PlaneGeometry(0.305, 0.152); mesh(G, pg, pm, 0, 0, 0.0065, false);
  for (const sx of [-0.11, 0.11]) mesh(G, new THREE.CylinderGeometry(0.006, 0.006, 0.004, 12).rotateX(Math.PI / 2), chrome, sx, 0.052, 0.009, false);
}

/** a clear plastic EVIDENCE bag (pillowy, a zip seal, the red printed strip); put the contents in bag.userData.inside */
export function makeEvidenceBag() {
  const G = new THREE.Group(), W = 0.24, H = 0.32, seg = 24;
  const g = new THREE.PlaneGeometry(W, H, seg, seg), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (W / 2), v = p.getY(i) / (H / 2), puff = Math.max(0, (1 - u * u) * (1 - v * v)); p.setZ(i, 0.018 * puff + 0.0015 * Math.sin(u * 9 + v * 5) * puff); }
  g.computeVertexNormals();
  const film = new THREE.MeshPhysicalMaterial({ color: "#eef4f8", roughness: 0.18, transparent: true, opacity: 0.28, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide });
  const top = new THREE.Mesh(g, film); top.renderOrder = 4; const bot = new THREE.Mesh(g, film); bot.rotation.y = Math.PI; bot.renderOrder = 4;
  // the printed strip lies on the top film (same puff)
  const pr = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: bagTex(), transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); pr.position.z = 0.0005; pr.renderOrder = 5;
  const seal = new THREE.Mesh(new THREE.BoxGeometry(W, 0.012, 0.006), new THREE.MeshStandardMaterial({ color: "#d9dfe4", roughness: 0.3, transparent: true, opacity: 0.8 })); seal.position.y = H / 2 - 0.012;
  const lie = new THREE.Group(); lie.rotation.x = -Math.PI / 2; lie.position.y = 0.019; lie.add(top, bot, pr, seal); G.add(lie);
  for (const o of [top, bot, pr, seal]) { o.userData.noInk = true; o.receiveShadow = true; }
  const inside = new THREE.Group(); inside.position.set(0, 0.012, 0.035); G.add(inside); G.userData.inside = inside;
  return G;
}

/** move the triangles of mesh m whose three corners pass keep(x, y, z) into a new geometry (m keeps the rest) */
function carve(m: THREE.Mesh, keep: (x: number, y: number, z: number) => boolean) {
  const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, P = g.attributes.position as THREE.BufferAttribute, a: number[] = [], b: number[] = [];
  for (let t = 0; t < P.count; t += 3) { let ok = true; for (let k = 0; k < 3 && ok; k++) ok = keep(P.getX(t + k), P.getY(t + k), P.getZ(t + k)); (ok ? a : b).push(t); }
  const pick = (list: number[]) => { const ng = new THREE.BufferGeometry(); for (const [name, at] of Object.entries(g.attributes)) { const A = at as THREE.BufferAttribute, out = new Float32Array(list.length * 3 * A.itemSize);
    list.forEach((t, i) => { for (let q = 0; q < 3 * A.itemSize; q++) out[i * 3 * A.itemSize + q] = A.array[t * A.itemSize + q]; }); ng.setAttribute(name, new THREE.BufferAttribute(out, A.itemSize)); } return ng; };
  if (!a.length) return null; m.geometry = pick(b); return pick(a);
}
/** fabric headliner under the roof (x from the windshield header back over the rear seats), with a dome light and grab handles */
function headliner(cab: THREE.Group) {
  const xs = [0.3, 0.2, -0.2, -0.6, -1.0, -1.25], ys = [1.335, 1.37, 1.42, 1.445, 1.43, 1.39], NX = 30, NZ = 16, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const yAt = (x: number) => { for (let i = 0; i < xs.length - 1; i++) if (x <= xs[i] && x >= xs[i + 1]) { const k = (xs[i] - x) / (xs[i] - xs[i + 1]); return ys[i] + (ys[i + 1] - ys[i]) * k; } return ys[ys.length - 1]; };
  for (let i = 0; i <= NX; i++) for (let k = 0; k <= NZ; k++) { const x = 0.3 - 1.55 * (i / NX), z = -0.68 + 1.36 * (k / NZ), w = Math.abs(z) / 0.68;
    pos.push(x, yAt(x) - 0.045 - 0.09 * Math.pow(w, 4), z); uv.push(i / NX * 3, k / NZ * 3); }
  for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) { const a = i * (NZ + 1) + k, b = a + NZ + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const felt = new THREE.MeshStandardMaterial({ map: feltTex(), color: "#ddd8ce", roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.35 });
  mesh(cab, g, felt, 0, 0, 0, true);
  mesh(cab, ext(rr(0.16, 0.012, 0.005), 0.1, 0.003), M("#d9d6cf", 0.5), -0.25, yAt(-0.25) - 0.052, 0, false);                       // dome light
  mesh(cab, ext(rr(0.13, 0.012, 0.005), 0.07, 0.003), M("#3a3c40", 0.6), 0.22, yAt(0.22) - 0.052, 0, false);                         // overhead console
  for (const [x, z] of [[-0.05, 0.62], [-0.85, 0.62], [-0.85, -0.62]]) mesh(cab, tube([[x - 0.08, yAt(x) - 0.1, z * 1.0], [x, yAt(x) - 0.13, z * 0.97], [x + 0.08, yAt(x) - 0.1, z * 1.0]], 0.008, 10), M("#6d6a64", 0.8), 0, 0, 0, false);
}

// ---------------------------------------------------------------- the cruiser
export type CruiserOpts = { driver?: { who: string; face?: string } | false; snow?: THREE.Material | false; visorDown?: boolean };
export type CruiserState = {
  t?: number;                          // seconds (drives the flash pattern)
  bar?: "off" | "flash" | "steady";    // lightbar: off, alternating red/blue, or all on
  spot?: { on: boolean; yaw: number; pitch?: number; beam?: number };   // yaw + = toward the car's front-left, rad; beam = visible-cone strength (0..1.5)
  headlights?: boolean; tail?: boolean;
  screen?: boolean; icon?: boolean;    // centre screen on, amber tire icon on
  cabin?: number;                      // cabin glow (screen / laptop light on faces), 0..1
  pin?: number;                        // 0 = pin held off the visor, 1 = stabbed into Ron's photo
  door?: number;                       // driver's door: 0 shut .. 1 open (about 63 degrees)
  barLight?: number;                   // strength of the red/blue light the bar throws on its surroundings (default 6; night ~10)
  sway?: number;                       // antenna sway (m/s of the car's speed change, signed)
};
type CruiserData = { bar: Bar; spot: Spot; push: THREE.MeshStandardMaterial[]; head: THREE.MeshStandardMaterial; heads: THREE.SpotLight[]; tail?: THREE.MeshStandardMaterial;
  screen: THREE.MeshBasicMaterial; texOn: THREE.Texture; texOff: THREE.Texture; laptop: THREE.MeshBasicMaterial; cabinL: THREE.PointLight; pin: THREE.Group; pinFrom: THREE.Vector3; pinTo: THREE.Vector3; antennas: THREE.Group[] };

export function makeCruiser(o: CruiserOpts = {}): THREE.Group {
  const car = makeRealCar("teslamodel3", { wideRoof: true, color: "#f4f4f2", snow: o.snow ?? false, driver: o.driver === undefined ? { who: "dale", face: "m_angry" } : o.driver });
  const body = car.children[0] as THREE.Group | undefined; if (!body) return car;
  car.userData.kind = "cruiser"; car.updateMatrixWorld(true);
  let bodyMesh: THREE.Mesh | null = null;
  body.traverse((ob) => {
    const m = ob as THREE.Mesh; if (!m.isMesh) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (m.renderOrder === 4 && mat.transparent && mat.opacity > 0.8 && !m.userData.windscreen) {   // the Tesla glass roof: a cruiser has a solid white roof outside and a grey-beige fabric headliner inside
      const inner = m.clone(); inner.material = new THREE.MeshStandardMaterial({ map: feltTex(), color: "#cfc8b8", roughness: 1, side: THREE.BackSide, envMapIntensity: 0.25 }); inner.renderOrder = 0; inner.castShadow = false; inner.userData.noInk = true; m.parent?.add(inner);
      // the glass mesh has mixed triangle winding (front-face culling left a sawtooth of white/dark triangles), so wind every face outward (away from a point low in the cabin: the front edge curves down, where +y alone picked the wrong side)
      const g = m.geometry.clone(), pos = g.attributes.position as THREE.BufferAttribute, toCar = new THREE.Matrix4().copy(car.matrixWorld).invert().multiply(m.matrixWorld);
      if (!g.index) g.setIndex([...Array(pos.count).keys()]);
      const ix = g.index!, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
      for (let f = 0; f < ix.count; f += 3) { A.fromBufferAttribute(pos, ix.getX(f)).applyMatrix4(toCar); B.fromBufferAttribute(pos, ix.getX(f + 1)).applyMatrix4(toCar); C.fromBufferAttribute(pos, ix.getX(f + 2)).applyMatrix4(toCar);
        const O = A.clone().add(B).add(C).divideScalar(3).sub(new THREE.Vector3(-0.3, 0.8, 0)); if (B.sub(A).cross(C.sub(A)).dot(O) < 0) { const t = ix.getX(f + 1); ix.setX(f + 1, ix.getX(f + 2)); ix.setX(f + 2, t); } }
      ix.needsUpdate = true; g.computeVertexNormals();
      // this one glass mesh also runs down into the windscreen: the solid roof stops on a straight line at the windscreen
      // header (car x 0.32), and a glass copy covers the windscreen part only (before, the jagged triangle boundary showed as white teeth)
      const HX = 0.32, cut = (mat: THREE.Material, keepFront: boolean, key: string) => { mat.onBeforeCompile = (sh) => { sh.uniforms.uToCar = { value: toCar };
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uToCar; varying float vCarX;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCarX = (uToCar * vec4(position, 1.0)).x;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vCarX;").replace("void main() {", `void main() { if (${keepFront ? "vCarX < " : "vCarX > "}${HX.toFixed(2)}) discard;`); };
        mat.customProgramCacheKey = () => key; return mat; };
      const glass = m.clone(); glass.userData.windscreen = true; glass.geometry = g; const gm = (m.material as THREE.Material).clone(); gm.side = THREE.DoubleSide; (gm as THREE.MeshPhysicalMaterial).opacity = 0.36; glass.material = cut(gm, true, "cruiserWindscreen"); m.parent?.add(glass);
      m.geometry = g; inner.geometry = g; inner.material = cut(inner.material as THREE.Material, false, "cruiserHeadliner");
      m.material = cut(new THREE.MeshStandardMaterial({ color: "#eceeee", roughness: 0.62, metalness: 0.05, side: THREE.FrontSide, envMapIntensity: 0.6 }), false, "cruiserRoof"); m.renderOrder = 0; return; }
    if (ob.name === "part1" && mat.map) {   // painted body: badge-free atlas + the black/white two-tone (black nose, fenders and tail; white doors and roof)
      bodyMesh = m; const pm = mat as THREE.MeshPhysicalMaterial; pm.map = cleanAtlas(mat.map, "body", [[0.742, 0.166, 0.016, "#ffffff"], [0.166, 0.85, 0.016, "#ffffff"]], false).map;
      pm.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCarP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCarP = position;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCarP;").replace("#include <color_fragment>", `#include <color_fragment>
          { float fr = 0.97 + 0.16 * (vCarP.y - 0.6), rr = -1.30 - 0.12 * (vCarP.y - 0.6);
            float w = smoothstep(rr - 0.004, rr + 0.004, vCarP.x) * (1.0 - smoothstep(fr - 0.004, fr + 0.004, vCarP.x));
            w *= smoothstep(0.24, 0.25, vCarP.y);      // black rocker sill under the doors
            diffuseColor.rgb *= mix(vec3(0.035, 0.037, 0.042), vec3(1.0), w);
            if (!gl_FrontFacing) diffuseColor.rgb = vCarP.y > 1.12 ? vec3(0.50, 0.47, 0.41) : vec3(0.045, 0.047, 0.05); }   // inside the shell: grey-beige headliner, dark grey-black trim
          `);
      };
      pm.customProgramCacheKey = () => "cruiserLivery"; pm.needsUpdate = true;
    }
    if (ob.name === "part3" && mat.map) {   // cabin + lamps: badge-free atlas, tail-lamp glow mask, no mirror-metal headliner
      const im = mat.clone(); const a = cleanAtlas(mat.map, "cabin", [[0.508, 0.656, 0.018, "#1b1b1d"]], true);
      im.map = a.map; im.emissiveMap = a.tail ?? null; im.emissive = new THREE.Color("#ffffff"); im.emissiveIntensity = 0; im.metalness = 0.18;
      im.onBeforeCompile = (sh) => {   // the lamp mask glows only in the tail-lamp clusters (the cabin has reddish trim that must not glow)
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCarP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCarP = position;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCarP;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= step(vCarP.x, -2.0);"); };
      im.customProgramCacheKey = () => "cruiserCabin"; im.needsUpdate = true; m.material = im;
    }
  });
  const ud = car.userData;
  // ---- the driver's door, cut out of the shell (body skin, window glass, door card) and hung on its front hinge
  const door = new THREE.Group(); door.position.set(0.95, 0, -0.9); car.add(door); ud.doorPivot = door;
  const inDoor = (x: number, y: number, z: number) => x < 0.985 && x > -0.235 && z < -0.5 && y > 0.21 && y < 1.4 && !(y > 1.02 && x > 0.85);
  const doorParts: THREE.Mesh[] = [];
  body.traverse((ob) => { const m = ob as THREE.Mesh; if (!m.isMesh || !/^part[123]$/.test(ob.name)) return;
    const cg = carve(m, ob.name === "part3" ? (x, y, z) => inDoor(x, y, z) && z < -0.62 && y < 1.02 : inDoor); if (!cg) return;
    cg.translate(-0.95, 0, 0.9); const dm = new THREE.Mesh(cg, m.material); dm.castShadow = m.castShadow; dm.receiveShadow = true; dm.renderOrder = m.renderOrder; dm.userData.noInk = true; door.add(dm); doorParts.push(dm); });
  // the hinge stubs and an inner pull handle on the door card
  for (const y of [0.42, 0.78]) mesh(door, new THREE.CylinderGeometry(0.012, 0.012, 0.06, 10), steel, -0.02, y, 0.05);
  // the door's inner side: the carved shell is only the outer skin (seen from inside it is see-through), so a solid trim card closes it,
  // with an armrest, a chrome pull and a map pocket; it sits just inside the skin and moves with the door
  { const trim = new THREE.MeshStandardMaterial({ color: "#2a2c31", roughness: 0.72 }), soft = new THREE.MeshStandardMaterial({ color: "#3a3d43", roughness: 0.85 });
    const card = mesh(door, new THREE.BoxGeometry(1.09, 0.72, 0.05), trim, -0.585, 0.63, 0.115); card.castShadow = true;
    mesh(door, new THREE.BoxGeometry(1.0, 0.07, 0.02), soft, -0.6, 0.98, 0.145);                       // top roll under the window
    mesh(door, new THREE.BoxGeometry(0.46, 0.05, 0.1), soft, -0.72, 0.74, 0.17);                        // armrest
    mesh(door, new THREE.BoxGeometry(0.12, 0.025, 0.025), steel, -0.36, 0.84, 0.15);                     // pull handle
    mesh(door, new THREE.BoxGeometry(0.62, 0.16, 0.035), soft, -0.66, 0.4, 0.155); }                     // map pocket
  const cab = new THREE.Group(); car.add(cab); headliner(cab);
  // fictional badges where the maker's were: nose, trunk lid, steering-wheel hub
  const badgeM = new THREE.MeshPhysicalMaterial({ map: badgeTex(), transparent: true, metalness: 0.6, roughness: 0.2, clearcoat: 1 });
  { const b1 = mesh(car, new THREE.CircleGeometry(0.035, 32), badgeM, 2.205, 0.64, 0, false); b1.rotation.y = Math.PI / 2; b1.rotateX(-0.5);
    const b2 = mesh(car, new THREE.CircleGeometry(0.035, 32), badgeM, -2.392, 0.93, 0, false); b2.rotation.y = -Math.PI / 2; b2.rotateX(-0.2);
    const sw = car.userData.steerSpin as THREE.Object3D | null; if (sw) { const hub = mesh(sw, new THREE.CylinderGeometry(0.05, 0.05, 0.012, 32).rotateX(Math.PI / 2), M("#1b1c1f", 0.5), 0, 0, 0.012, false); hub.add(mesh(new THREE.Group(), new THREE.CircleGeometry(0.035, 32), badgeM, 0, 0, 0.0075, false)); } }
  // ---- livery decals projected onto the body shell (only faces that point out of the side they are applied to)
  const decals = new THREE.Group(); car.add(decals);
  const decal = (pos: THREE.Vector3, rotY: number, size: THREE.Vector3, tex: THREE.Texture, out: THREE.Vector3, rotX = 0) => {
    if (!bodyMesh) return; const e = new THREE.Euler(rotX, rotY, 0, "YXZ"); car.updateMatrixWorld(true);
    for (const target of [bodyMesh as THREE.Mesh, ...doorParts.filter((d) => (d.material as THREE.Material) === (bodyMesh as THREE.Mesh).material)]) {
    const g = new DecalGeometry(target, pos, e, size), P = g.attributes.position as THREE.BufferAttribute, keep: number[] = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let t = 0; t < P.count; t += 3) { a.fromBufferAttribute(P, t); b.fromBufferAttribute(P, t + 1).sub(a); c.fromBufferAttribute(P, t + 2).sub(a); if (b.cross(c).normalize().dot(out) > 0.3) keep.push(t); }
    const ng = new THREE.BufferGeometry(); for (const [k, at] of Object.entries(g.attributes)) { const A = at as THREE.BufferAttribute, arr = new Float32Array(keep.length * 3 * A.itemSize);
      keep.forEach((t, i) => { for (let q = 0; q < 3 * A.itemSize; q++) arr[i * 3 * A.itemSize + q] = A.array[t * A.itemSize + q]; }); ng.setAttribute(k, new THREE.BufferAttribute(arr, A.itemSize)); }
    const m = new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const dm = new THREE.Mesh(ng, m); dm.renderOrder = 2; dm.receiveShadow = true; dm.userData.noInk = true;
    if (target === bodyMesh) decals.add(dm); else { ng.translate(-0.95, 0, 0.9); door.add(dm); } }
  };
  decal(new THREE.Vector3(-0.17, 0.66, -0.95), Math.PI, new THREE.Vector3(2.06, 0.52, 0.45), sideTex("left"), new THREE.Vector3(0, 0, -1));
  decal(new THREE.Vector3(-0.17, 0.66, 0.95), 0, new THREE.Vector3(2.06, 0.52, 0.45), sideTex("right"), new THREE.Vector3(0, 0, 1));
  decal(new THREE.Vector3(1.55, 0.66, -0.9), Math.PI, new THREE.Vector3(0.42, 0.21, 0.4), unitTex(), new THREE.Vector3(0, 0, -1));
  decal(new THREE.Vector3(1.55, 0.66, 0.9), 0, new THREE.Vector3(0.42, 0.21, 0.4), unitTex(), new THREE.Vector3(0, 0, 1));
  decal(new THREE.Vector3(-2.3, 0.98, 0), -Math.PI / 2, new THREE.Vector3(0.78, 0.2, 0.5), trunkTex(), new THREE.Vector3(-1, 0, 0));
  // ---- exterior equipment
  const bar = lightbar(car, -0.47, 1.478); ud.barTop = new THREE.Vector3(-0.47, 1.6, 0);
  const spot = spotlight(car, new THREE.Vector3(0.44, 1.135, -0.93));
  const push = pushBar(car, 2.33);
  plate(car, 2.275, 0.44, 1, -0.05); plate(car, -2.445, 0.62, -1, 0.12);
  // antennas: two whips on the trunk lid (a long VHF whip and a stubby UHF one), spring bases
  const antennas: THREE.Group[] = [];
  for (const [ax, az, len] of [[-1.92, -0.3, 0.72], [-1.98, 0.28, 0.2]] as [number, number, number][]) {
    const A = new THREE.Group(); A.position.set(ax, 1.15, az); car.add(A);
    mesh(A, new THREE.CylinderGeometry(0.018, 0.022, 0.018, 18), blackPlastic, 0, 0.009, 0);
    mesh(A, new THREE.CylinderGeometry(0.007, 0.007, 0.05, 10), steel, 0, 0.04, 0);
    const whip = new THREE.Group(); whip.position.y = 0.065; A.add(whip); mesh(whip, new THREE.CylinderGeometry(0.0018, 0.003, len, 6), steel, 0, len / 2, 0); mesh(whip, new THREE.SphereGeometry(0.004, 8, 6), steel, 0, len, 0);
    A.userData.whip = whip; antennas.push(A);
  }
  // exhaust tip under the rear bumper (this cruiser idles: the story needs exhaust in #16)
  { const t = new THREE.CylinderGeometry(0.036, 0.036, 0.16, 24, 1, true); t.rotateZ(Math.PI / 2); mesh(car, t, chrome, -2.34, 0.27, -0.52);
    const inner = new THREE.CircleGeometry(0.03, 20); inner.rotateY(-Math.PI / 2); mesh(car, inner, M("#0b0b0b", 0.9), -2.40, 0.27, -0.52, false);
    const lip = new THREE.TorusGeometry(0.036, 0.004, 8, 24); lip.rotateY(Math.PI / 2); mesh(car, lip, chrome, -2.42, 0.27, -0.52); }
  ud.exhaust = new THREE.Vector3(-2.44, 0.27, -0.52); ud.exhaustDir = new THREE.Vector3(-1, 0, 0);
  // headlights: LED projector lenses + DRL strip behind the dark covers, and two real SpotLights
  const head = new THREE.MeshStandardMaterial({ color: "#d8dde2", emissive: new THREE.Color("#f4f6ff"), emissiveIntensity: 0, roughness: 0.15, metalness: 0.4 });
  const heads: THREE.SpotLight[] = [];
  for (const s of [-1, 1]) {
    for (const [dx, dz] of [[0.0, 0.0], [-0.07, 0.09]]) { const pr = new THREE.CylinderGeometry(0.026, 0.026, 0.02, 20); pr.rotateZ(-Math.PI / 2); mesh(car, pr, head, 1.98 + dx, 0.715, s * (0.6 + dz), false); }
    const drl = tube([[2.05, 0.69, s * 0.52], [2.0, 0.705, s * 0.64], [1.9, 0.73, s * 0.76]], 0.006, 12); mesh(car, drl, head, 0, 0, 0, false);
    const L = new THREE.SpotLight("#f2f4ff", 0, 40, 0.42, 0.55, 1.6); L.position.set(2.08, 0.72, s * 0.62); const tg = new THREE.Object3D(); tg.position.set(12, -0.4, s * 1.0); car.add(L, tg); L.target = tg; heads.push(L);
  }
  // ---- cabin
  // police console between the seats: radio head + siren / lightbar controller on an angled steel pod
  { const pod = new THREE.Group(); pod.position.set(0.47, 0.66, 0.0); pod.rotation.z = -0.55; cab.add(pod);
    mesh(pod, ext(rr(0.2, 0.06, 0.01), 0.2, 0.004), steel, 0, 0, 0);
    const face = new THREE.PlaneGeometry(0.19, 0.19 * 0.5); face.rotateX(-Math.PI / 2); face.rotateY(-Math.PI / 2); mesh(pod, face, new THREE.MeshBasicMaterial({ map: radioTex() }), 0, 0.0315, 0, false);
    for (let k = 0; k < 4; k++) mesh(pod, new THREE.CylinderGeometry(0.006, 0.006, 0.012, 10), satin, -0.07 + k * 0.045, 0.036, 0.085, false);
    // hand mic on a clip by the dash, coiled cord down to the pod
    const mic = new THREE.Group(); mic.position.set(0.66, 0.84, 0.1); cab.add(mic);
    mesh(mic, ext(rr(0.05, 0.075, 0.018), 0.026, 0.005), blackPlastic, 0, 0, 0); mesh(mic, new THREE.BoxGeometry(0.012, 0.02, 0.03), M("#3a3c40", 0.5), -0.026, 0.01, 0);
    const coil: [number, number, number][] = []; for (let i = 0; i <= 60; i++) { const k = i / 60, a = i * 1.1; coil.push([0.65 - 0.17 * k + Math.cos(a) * 0.008, 0.8 - 0.12 * k, 0.1 - 0.08 * k + Math.sin(a) * 0.008]); }
    mesh(cab, tube(coil, 0.0025, 240), blackPlastic, 0, 0, 0, false); }
  // laptop mount: floor pole by the passenger knee, swing arm, rugged laptop turned toward Dale
  const laptop = new THREE.MeshBasicMaterial({ map: laptopTex(), color: new THREE.Color(0.25, 0.25, 0.25) });
  { mesh(cab, new THREE.CylinderGeometry(0.016, 0.02, 0.5, 14), steel, 0.52, 0.42, 0.24); mesh(cab, tube([[0.52, 0.66, 0.24], [0.5, 0.72, 0.18], [0.47, 0.76, 0.12]], 0.012, 12), steel);
    const L = new THREE.Group(); L.position.set(0.46, 0.78, 0.1); L.rotation.y = -0.65; cab.add(L);
    mesh(L, ext(rr(0.3, 0.022, 0.01), 0.22, 0.004), M("#2c2e33", 0.6, 0.2), 0, 0, 0);                 // base (keyboard deck)
    const kb = new THREE.PlaneGeometry(0.26, 0.15); kb.rotateX(-Math.PI / 2); mesh(L, kb, M("#121315", 0.8), 0, 0.0125, 0.02, false);
    for (const s of [-1, 1]) mesh(L, ext(rr(0.04, 0.035, 0.01), 0.24, 0.005), rubber, s * 0.165, 0, 0);   // rubber bumpers
    const lid = new THREE.Group(); lid.position.set(0, 0.012, -0.11); lid.rotation.x = -1.85 + Math.PI / 2; L.add(lid);
    mesh(lid, ext(rr(0.3, 0.2, 0.012), 0.016, 0.004), M("#2c2e33", 0.6, 0.2), 0, 0.1, 0);
    const scr = new THREE.PlaneGeometry(0.27, 0.168); mesh(lid, scr, laptop, 0, 0.1, 0.0125, false); }
  // driver's sun visor, lowered: photos of tyres, the hooded-figure sketch, Ron's polaroid, red string, the pin
  const visor = new THREE.Group(); visor.position.set(0.23, 1.315, -0.37); visor.rotation.z = o.visorDown === false ? -Math.PI / 2 + 0.05 : 0.3; cab.add(visor);
  mesh(visor, new THREE.CylinderGeometry(0.006, 0.006, 0.36, 10).rotateX(Math.PI / 2), M("#c9c4ba", 0.6), 0, 0, 0);
  const vPanel = mesh(visor, ext(rr(0.022, 0.17, 0.01), 0.37, 0.006), M("#c9c3b8", 0.85), 0.004, -0.088, 0);   // fabric-covered board
  vPanel.castShadow = true;
  const face = new THREE.Group(); face.position.set(-0.0195, -0.088, 0); face.rotation.y = -Math.PI / 2; visor.add(face);   // local +x = toward the car's right, +y up, facing the driver
  const ph = (kind: string, x: number, y: number, w: number, rot: number) => { const p = mesh(face, new THREE.PlaneGeometry(w, w * 300 / 256), new THREE.MeshStandardMaterial({ map: photoTex(kind), roughness: 0.55 }), x, y, 0.002 + Math.random() * 0.001, false); p.rotation.z = rot; return p; };
  ph("t1", -0.135, 0.02, 0.07, 0.1); ph("t2", -0.06, -0.035, 0.065, -0.08); ph("t3", 0.135, 0.03, 0.066, -0.12);
  ph("sketch", 0.065, -0.005, 0.085, 0.05); const ronP = ph("ron", -0.005, 0.035, 0.065, -0.04);
  for (const y of [0.052, -0.052]) mesh(face, new THREE.BoxGeometry(0.36, 0.011, 0.003), M("#1b1b1d", 0.9), 0, y, 0.004, false);   // elastic straps
  const red = M("#c8141a", 0.6); const strand = (a: [number, number], b: [number, number]) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const s = mesh(face, new THREE.CylinderGeometry(0.0009, 0.0009, d, 4), red, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.0055, false); s.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2; };
  const tacks: [number, number][] = [[-0.135, 0.05], [-0.06, -0.01], [0.135, 0.06], [0.065, 0.03], [-0.005, 0.065]];
  for (const t of tacks.slice(0, 4)) { strand(t, [0.065, 0.03]); mesh(face, new THREE.SphereGeometry(0.004, 10, 8), M("#e8d14a", 0.4), t[0], t[1], 0.006, false); }
  strand([-0.005, 0.065], [0.065, 0.03]);
  const pin = new THREE.Group(); face.add(pin); mesh(pin, new THREE.SphereGeometry(0.0065, 12, 10), M("#d01a1a", 0.35), 0, 0, 0.012, false); mesh(pin, new THREE.CylinderGeometry(0.0012, 0.0012, 0.014, 6).rotateX(Math.PI / 2), chrome, 0, 0, 0.004, false);
  const pinTo = new THREE.Vector3(ronP.position.x + 0.006, ronP.position.y + 0.012, 0), pinFrom = new THREE.Vector3(ronP.position.x + 0.02, ronP.position.y - 0.03, 0.07); pin.position.copy(pinFrom);
  ud.visorFace = face;
  // the centre screen overlay (fictional UI; the amber tire icon switches on in #17)
  const texOff = screenTex(false), texOn = screenTex(true), screen = new THREE.MeshBasicMaterial({ map: texOff, color: new THREE.Color(0.9, 0.9, 0.9), toneMapped: true });
  { const S = new THREE.Group(); S.position.set(0.79, 1.02, 0.0); S.rotation.set(0, -Math.PI / 2, 0); S.rotateX(-0.12); cab.add(S); mesh(S, new THREE.PlaneGeometry(0.36, 0.225), screen, 0, 0, 0.004, false);
    const ic = new THREE.Object3D(); ic.position.set(-0.106, -0.035, 0.01); S.add(ic); ud.dashIcon = ic; }
  // cabin light (screen + laptop glow on the faces) and the passenger-seat anchor
  const cabinL = new THREE.PointLight("#bcd2ff", 0, 2.2, 1.4); cabinL.position.set(0.62, 1.0, 0.05); cab.add(cabinL);
  const seat = new THREE.Object3D(); seat.position.set(0.12, 0.52, 0.37); seat.rotation.z = 0.08; cab.add(seat); ud.seatAnchor = seat;
  { const fill = new THREE.PointLight("#fff0dc", 1.7, 2.6, 1.4); fill.position.set(-0.1, 1.2, 0); fill.castShadow = false; cab.add(fill); }   // soft cabin fill (sky through the glass): the driver and seats never sink to black
  cab.traverse((ob) => { ob.userData.noInk = true; });
  ud.spotHead = spot.pitch; ud.spotLens = new THREE.Vector3(0.44 + 0.07, 1.135 + 0.07, -0.93);
  ud.driverEye = new THREE.Vector3(0.12, 1.09, -0.37);
  const tail = (body.getObjectByName("part3") as THREE.Mesh | undefined)?.material as THREE.MeshStandardMaterial | undefined;
  ud.cruiser = { bar, spot, push, head, heads, tail, screen, texOn, texOff, laptop, cabinL, pin, pinFrom, pinTo, antennas } as CruiserData;
  setCruiser(car, {});
  return car;
}

/** Set the cruiser's lights and moving parts for this frame (call every frame from the set's update). */
export function setCruiser(car: THREE.Group, s: CruiserState) {
  const d = car.userData.cruiser as CruiserData | undefined; if (!d) return;
  const t = s.t ?? 0, mode = s.bar ?? "off";
  // flash pattern: 150 ms quad-flash per side, sides alternate every 0.5 s; inner/outer heads offset
  const ph = (t * 2) % 1, side = ph < 0.5 ? 0 : 1, q = ((t * 2) % 0.5) / 0.5, pulse = Math.floor(q * 8) % 2 === 0 && q < 0.75 ? 1 : 0;
  const on = (grp: number) => mode === "steady" ? 1 : mode === "off" ? 0 : grp === 2 ? 0 : (grp < 2 ? side === 0 : side === 1) ? pulse : 0;
  d.bar.led.forEach((m, i) => { m.emissiveIntensity = on(i) * (i === 2 ? 3 : 9); });
  d.bar.lens[0].emissiveIntensity = Math.max(on(0), on(1)) * 0.9; d.bar.lens[2].emissiveIntensity = Math.max(on(3), on(4)) * 0.9; d.bar.lens[1].emissiveIntensity = 0;
  const bl = s.barLight ?? 6; d.bar.lights[0].intensity = Math.max(on(0), on(1)) * bl; d.bar.lights[1].intensity = Math.max(on(3), on(4)) * bl * 1.15;
  d.push[0].emissiveIntensity = on(1) * 6; d.push[1].emissiveIntensity = on(3) * 6;
  // spotlight
  const sp = s.spot; d.spot.yaw.rotation.y = sp?.yaw ?? 0.25; d.spot.pitch.rotation.z = sp?.pitch ?? -0.05;
  d.spot.light.intensity = sp?.on ? 900 : 0; d.spot.lens.emissiveIntensity = sp?.on ? 6 : 0; (d.spot.cone.material as THREE.ShaderMaterial).uniforms.uI.value = sp?.on ? (sp.beam ?? 0.6) : 0; d.spot.cone.visible = !!sp?.on;
  d.spot.handle.rotation.y = d.spot.yaw.rotation.y;
  // headlights / tail lights
  d.head.emissiveIntensity = s.headlights ? 5 : 0; d.heads.forEach((L) => (L.intensity = s.headlights ? 420 : 0));
  if (d.tail) d.tail.emissiveIntensity = s.tail ?? s.headlights ? 2.2 : 0;
  // screens + cabin glow
  const scr = s.screen ?? true; d.screen.map = s.icon ? d.texOn : d.texOff; d.screen.color.setScalar(scr ? 0.95 : 0.04);
  d.laptop.color.setScalar(scr ? 0.85 : 0.05); d.cabinL.intensity = (s.cabin ?? 0) * 1.6;
  const dp = car.userData.doorPivot as THREE.Group | undefined; if (dp) dp.rotation.y = -1.1 * Math.min(1, Math.max(0, s.door ?? 0));
  // visor pin
  d.pin.position.lerpVectors(d.pinFrom, d.pinTo, Math.min(1, Math.max(0, s.pin ?? 0)));
  // antenna sway (a damped lean against acceleration)
  d.antennas.forEach((A, i) => { const w = A.userData.whip as THREE.Group; w.rotation.z = (s.sway ?? 0) * (i ? 0.02 : 0.06) + Math.sin(t * 7 + i) * 0.01 * Math.min(1, Math.abs(s.sway ?? 0)); });
}
