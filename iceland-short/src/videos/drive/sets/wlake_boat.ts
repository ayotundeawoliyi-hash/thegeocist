// Ron's boat and its trailer (winter short, shots 10, 11, 28, 30, 31). Everything is modelled in code with real
// proportions: a 5.8 m centre-console fishing boat with a lofted fibreglass hull (deadrise V, two lifting strakes a side,
// reverse chines, flared topsides, raked transom and stem), gunwale caps with a rub rail, non-skid deck, raised casting
// deck with hatches, centre console (windshield, grab rail, wheel, throttle, sonar screen, compass), leaning post with
// rod holders, an outboard motor (cowling, midsection, shaft, anti-cavitation plate, gearcase, skeg, 3-blade prop, clamp
// bracket, trim ram), stainless cleats and bow rail, fishing rods (blank, cork grip, reel, guides, line), a cooler, a
// folding deck chair for Ron and a transom that reads NAME? (masking tape) or WINTER (paint). A SOLD tag swings off the
// bow rail. The galvanised trailer has a real frame, carpeted bunks, keel rollers, torsion axle, wheels that roll, fenders,
// winch post with strap, light bar, plate and a coupler at the exported hitch point.
//
// API (all lengths in metres):
//   makeBoat(o?)            -> THREE.Group. Local frame: +x = bow, +y = up, +z = starboard, origin on the design waterline
//                             at mid-length. Draft 0.32 m (keel at y = -0.32), so on water put origin at the water level.
//     boat.userData.api : BoatApi
//       setName("tape" | "winter" | "blank")   transom + aft hull sides lettering
//       setSold(on)                            the SOLD tag on the bow rail
//       setSnow(k 0..1)                        snow piling on deck, gunwales, console, cooler, cowl, transom (k animates)
//       setTilt(rad)                           outboard tilt about the transom bracket (0 = running, ~1.1 = trailering)
//       setChair(on) / setRods(on)             lake props (deck chair, Ron's rod with the line out and bobber)
//       update(t, swing?)                      SOLD tag pendulum (swing = extra push, e.g. from towing acceleration)
//       ronSeat                                Vector3 (boat-local) where Ron's seated card goes (feet on the deck)
//       lineTip / bobber                       Object3Ds: rod tip and bobber (boat-local); bobber floats at y = 0 when on water
//       cleats                                 Record<name, Vector3> boat-local rope points
//   bobBoat(boat, t, k=1)  -> heave / roll / pitch on calm water (call every frame, after placing the boat's base pose)
//   makeTrailer(o?)        -> THREE.Group, +x = toward the hitch, origin on the ground under the axle centre.
//     trailer.userData.hitch      Vector3 coupler socket (local)  (x 4.05, y 0.46)
//     trailer.userData.boatMount  Vector3 where the boat origin sits; boat rotation = trailer rotation
//     trailer.userData.api        { roll(rad), setSnow(k), setLights(on) }
//   makeBoatOnTrailer(o?)  -> { group, boat, trailer } with the boat strapped on, motor tilted up.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, fit, LAT, rbox } from "../kit";

// ---------------------------------------------------------------------------------------------------------------- utils
const sm = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
function rnd(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const MC = new Map<string, THREE.Material>();
const mc = <T extends THREE.Material>(k: string, f: () => T): T => { let m = MC.get(k) as T | undefined; if (!m) { m = f(); m.userData.noInk = true; MC.set(k, m); } return m; };
function add(p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; o.userData.noInk = true; p.add(o); return o;
}
/** a tube along a polyline / curve */
function tube(pts: THREE.Vector3[], r: number, seg = 24, rs = 8, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, "centripetal"), seg, r, rs, closed);
}
/** cylinder between two points */
function rod(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1 = r0, seg = 10) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); return g;
}

// ------------------------------------------------------------------------------------------------------------ materials
/** gelcoat: glossy fibreglass with a faint orange-peel normal */
const peel = () => ctex("wl_peel", 256, 256, (g, r) => { g.fillStyle = "rgb(128,128,255)"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) { const x = r() * 256, y = r() * 256, a = r() * 6.28; g.fillStyle = `rgba(${128 + Math.cos(a) * 30},${128 + Math.sin(a) * 30},255,0.35)`; g.beginPath(); g.arc(x, y, 1 + r() * 3, 0, 6.28); g.fill(); } });
const gel = (c: string, rough = 0.16) => mc("gel" + c + rough, () => { const t = peel().clone(); t.colorSpace = THREE.NoColorSpace; t.repeat.set(3, 3); t.needsUpdate = true;
  return new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.06, normalMap: t, normalScale: new THREE.Vector2(0.08, 0.08), envMapIntensity: 1.2 }); });
const steel = () => mc("steel", () => new THREE.MeshStandardMaterial({ color: "#d9dde2", metalness: 1, roughness: 0.18, envMapIntensity: 1.4 }));
const alu = () => mc("alu", () => new THREE.MeshStandardMaterial({ color: "#c3c7cc", metalness: 0.9, roughness: 0.34 }));
const blackPl = () => mc("blk", () => new THREE.MeshStandardMaterial({ color: "#16171a", roughness: 0.42, metalness: 0.1 }));
const rubber = () => mc("rub", () => new THREE.MeshStandardMaterial({ color: "#141416", roughness: 0.9 }));
/** non-skid deck: raised diamond pattern (colour + normal), light grey */
const nonskid = () => mc("nonskid", () => {
  const n = ctex("wl_nsk_n", 256, 256, (g) => { g.fillStyle = "rgb(128,128,255)"; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < 256; x += 16) { g.fillStyle = "rgb(150,150,240)"; g.fillRect(x + 2, y + 2, 5, 5); g.fillStyle = "rgb(106,106,240)"; g.fillRect(x + 7, y + 7, 5, 5); } });
  const nt = n.clone(); nt.colorSpace = THREE.NoColorSpace; nt.repeat.set(6, 6); nt.needsUpdate = true;
  const c = ctex("wl_nsk_c", 256, 256, (g, r) => { g.fillStyle = "#d9dcdc"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${90 + r() * 40},${90 + r() * 40},${90 + r() * 40},${0.05 + r() * 0.08})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3); } });
  const ct = c.clone(); ct.repeat.set(2, 2); ct.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: ct, normalMap: nt, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.7 }); });
/** woven marine vinyl for cushions */
const vinyl = (c: string) => mc("vin" + c, () => { const t = ctex("wl_vin", 128, 128, (g, r) => { g.fillStyle = "rgb(128,128,255)"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${110 + r() * 40},${110 + r() * 40},255,0.5)`; g.fillRect(r() * 128, r() * 128, 2, 2); } }).clone();
  t.colorSpace = THREE.NoColorSpace; t.repeat.set(4, 4); t.needsUpdate = true; return new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, sheen: 0.3, normalMap: t, normalScale: new THREE.Vector2(0.3, 0.3) }); });
/** galvanised steel with spangle */
const galv = () => mc("galv", () => { const t = ctex("wl_spangle", 256, 256, (g, r) => { g.fillStyle = "#b8bcc0"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { const x = r() * 256, y = r() * 256, s = 6 + r() * 18, v = 160 + r() * 60; g.fillStyle = `rgb(${v},${v + 3},${v + 6})`; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.047 + r() * 0.4; g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } g.fill(); }
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(90,70,50,${r() * 0.15})`; g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 10, 0, 6.28); g.fill(); } }).clone();
  t.repeat.set(2, 2); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, color: "#ffffff", metalness: 0.75, roughness: 0.42 }); });
/** braided nylon rope (diagonal strands) */
export const ropeMat = (c = "#e8e2d0") => mc("rope" + c, () => { const t = ctex("wl_rope" + c, 64, 256, (g) => { g.fillStyle = c; g.fillRect(0, 0, 64, 256);
  for (let y = -64; y < 256; y += 10) { g.strokeStyle = "rgba(0,0,0,0.28)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 32); g.stroke(); g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y + 4); g.lineTo(64, y + 36); g.stroke(); } }).clone();
  t.repeat.set(1, 30); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); });
const snowMat = () => mc("bsnow", () => { const n = ctex("wl_snow_n", 256, 256, (g, r) => { g.fillStyle = "rgb(128,128,255)"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${100 + r() * 56},${100 + r() * 56},255,0.6)`; g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 4, 0, 6.28); g.fill(); } }).clone();
  n.colorSpace = THREE.NoColorSpace; n.repeat.set(3, 3); n.needsUpdate = true;
  return new THREE.MeshPhysicalMaterial({ color: "#f6f9ff", roughness: 0.78, normalMap: n, normalScale: new THREE.Vector2(0.5, 0.5), sheen: 0.4, sheenColor: new THREE.Color("#ffffff") }); });

// ----------------------------------------------------------------------------------------------------------- hull loft
export const BOAT = { L: 5.8, keel: -0.32, deck: 0.16 };
const L = BOAT.L, NS = 44;
type Sec = { pts: [number, number][]; creases: number[] };   // half profile (z, y) from keel to gunwale
const chineHB = (k: number) => k < 0.42 ? 1.0 : Math.pow(Math.max(0, 1 - Math.pow((k - 0.42) / 0.58, 2.1)), 0.62);
const gunHB = (k: number) => 1.15 * (k < 0.5 ? 1 - 0.03 * (0.5 - k) : Math.pow(Math.max(0, 1 - Math.pow((k - 0.5) / 0.5, 2.4)), 0.5));
export const sheerY = (k: number) => 0.74 + 0.08 * k + 0.26 * Math.pow(Math.max(0, (k - 0.45) / 0.55), 2);
const keelY = (k: number) => BOAT.keel + 0.92 * Math.pow(Math.max(0, (k - 0.6) / 0.4), 2.1);
const dead = (k: number) => (17 + 30 * sm(0.45, 1, k)) * Math.PI / 180;
function section(k: number): Sec {
  const bc = chineHB(k), bg = Math.max(gunHB(k), bc + 0.02), yk = keelY(k), td = Math.tan(dead(k)), ys = sheerY(k);
  const ws = Math.min(0.035, 0.07 * bc), wc = Math.min(0.06, 0.1 * bc);
  const pts: [number, number][] = [[0, yk]], creases: number[] = [];
  let z = 0, y = yk;
  for (const f of [0.34, 0.66]) { const zs = f * (bc - 2 * ws); y += (zs - z) * td; z = zs; pts.push([z, y]); creases.push(pts.length - 1); z += ws; pts.push([z, y]); creases.push(pts.length - 1); }
  y += (bc - z) * td; z = bc; pts.push([z, y]); creases.push(pts.length - 1);
  z += wc; y -= wc * 0.08; pts.push([z, y]); creases.push(pts.length - 1);
  // flared topsides: convex curve up to the sheer
  const z0 = z, y0 = y;
  for (let i = 1; i <= 5; i++) { const t = i / 5; pts.push([lerp(z0, bg, Math.pow(t, 0.55)), lerp(y0, ys, t)]); }
  return { pts, creases };
}
/** x position of a profile point: rake at the stem, raked transom aft */
function px(k: number, y: number, yk: number) {
  const x = -L / 2 + L * k;
  const stem = 0.42 * sm(0.62, 1, k) * (y - yk);
  const tr = 0.2 * Math.max(0, 1 - k * 9) * (y - BOAT.keel);
  return x + stem + tr;
}
/** Hull: strips between creases (sharp edges at strakes and chines, smooth along the length), split by material zone */
function hullGeos() {
  const secs: Sec[] = [], ks: number[] = [];
  for (let i = 0; i <= NS; i++) { const k = Math.pow(i / NS, 0.92); ks.push(k); secs.push(section(Math.min(k, 0.9995))); }
  const np = secs[0].pts.length, creaseSet = secs[0].creases;
  // segment ranges [a,b] of profile indices that are smooth inside
  const cuts = [0, ...creaseSet, np - 1], ranges: [number, number][] = [];
  for (let i = 0; i < cuts.length - 1; i++) if (cuts[i + 1] > cuts[i]) ranges.push([cuts[i], cuts[i + 1]]);
  const bottom: THREE.BufferGeometry[] = [], top: THREE.BufferGeometry[] = [];
  for (const side of [1, -1]) for (const [a, b] of ranges) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], w = b - a + 1;
    for (let s = 0; s <= NS; s++) { const sc = secs[s], yk = sc.pts[0][1];
      for (let j = a; j <= b; j++) { const [z, y] = sc.pts[j]; pos.push(px(ks[s], y, yk), y, side * z); uv.push(px(ks[s], y, yk), y + z); } }
    for (let s = 0; s < NS; s++) for (let j = 0; j < w - 1; j++) { const p = s * w + j, q = p + w;
      if (side > 0) idx.push(p, q, p + 1, p + 1, q, q + 1); else idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    (a >= creaseSet[creaseSet.length - 1] ? top : bottom).push(g);
  }
  // transom: fan from the centre of the aft section (both halves)
  const s0 = secs[0], yk0 = s0.pts[0][1], tp: number[] = [], cy = (yk0 + sheerY(0)) / 2;
  const ring: [number, number][] = [...s0.pts.map(([z, y]) => [z, y] as [number, number])];
  const full = [...ring.slice().reverse().map(([z, y]) => [-z, y] as [number, number]), ...ring.slice(1)];
  for (let i = 0; i < full.length - 1; i++) { const [z1, y1] = full[i], [z2, y2] = full[i + 1];
    tp.push(px(0, cy, yk0), cy, 0, px(0, y2, yk0), y2, z2, px(0, y1, yk0), y1, z1); }
  // close the top of the transom between the two sheer points
  { const [z1, y1] = full[full.length - 1], [z2, y2] = full[0]; tp.push(px(0, cy, yk0), cy, 0, px(0, y2, yk0), y2, z2, px(0, y1, yk0), y1, z1); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.Float32BufferAttribute(tp, 3)); tg.computeVertexNormals();
  return { bottom: mergeGeometries(bottom), top: mergeGeometries(top), transom: tg, secs, ks };
}
/** half beam of the gunwale (outer) at k and the inner coaming line */
export const gunwaleZ = (k: number) => Math.max(gunHB(k), chineHB(k) + 0.02);
const sheerX = (k: number) => px(k, sheerY(k), keelY(k));

// --------------------------------------------------------------------------------------------------- lettering textures
const NAVY = "#14263f";
function winterTex() {
  return ctex("wl_winter", 1024, 256, (g) => { g.clearRect(0, 0, 1024, 256); g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `italic 900 178px ${LAT}`; g.lineJoin = "round"; g.strokeStyle = "#0a1526"; g.lineWidth = 18; g.strokeText("WINTER", 512, 128);
    const gr = g.createLinearGradient(0, 40, 0, 220); gr.addColorStop(0, "#fff8e4"); gr.addColorStop(0.55, "#f2d58a"); gr.addColorStop(1, "#c89a3c"); g.fillStyle = gr; g.fillText("WINTER", 512, 128);
    g.fillStyle = "rgba(255,255,255,0.55)"; g.fillRect(150, 212, 724, 6); });
}
/** masking tape strips with NAME? in black marker */
function tapeTex() {
  return ctex("wl_tape", 1024, 320, (g, r) => { g.clearRect(0, 0, 1024, 320);
    const strip = (x: number, y: number, w: number, h: number, a: number) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "#e6d6a8"; g.beginPath();
      g.moveTo(-w / 2, -h / 2); for (let i = 0; i <= 12; i++) g.lineTo(-w / 2 + (w * i) / 12, -h / 2 + (r() - 0.5) * 3); for (let i = 0; i <= 6; i++) g.lineTo(w / 2 + (r() - 0.5) * 6, -h / 2 + (h * i) / 6);
      for (let i = 12; i >= 0; i--) g.lineTo(-w / 2 + (w * i) / 12, h / 2 + (r() - 0.5) * 3); for (let i = 6; i >= 0; i--) g.lineTo(-w / 2 + (r() - 0.5) * 6, -h / 2 + (h * i) / 6); g.fill();
      g.fillStyle = "rgba(120,100,60,0.12)"; for (let i = 0; i < 40; i++) g.fillRect(-w / 2 + r() * w, -h / 2 + r() * h, 2 + r() * 8, 1); g.restore(); };
    strip(512, 92, 900, 120, -0.015); strip(500, 214, 880, 120, 0.01);
    g.save(); g.translate(512, 158); g.rotate(-0.03); g.fillStyle = "#111"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 196px "Comic Sans MS", "DejaVu Sans", ${LAT}`;
    g.strokeStyle = "#111"; g.lineWidth = 6; g.lineJoin = "round"; g.strokeText("NAME?", 0, 6); g.fillText("NAME?", 0, 6); g.restore(); });
}
function cowlTex() {
  return ctex("wl_cowl", 512, 256, (g) => { g.clearRect(0, 0, 512, 256); g.textAlign = "left"; g.textBaseline = "middle";
    g.fillStyle = "#f2f2f2"; g.font = `italic 900 74px ${LAT}`; g.fillText("NORTHFIN", 30, 96);
    g.fillStyle = "#c8202a"; g.fillRect(30, 140, 300, 10); g.fillStyle = "#f2f2f2"; g.font = `800 58px ${LAT}`; g.fillText("150", 350, 160); g.font = `700 26px ${LAT}`; g.fillText("FOUR STROKE", 30, 190); });
}
function soldTex() {
  return ctex("wl_sold", 256, 384, (g) => { g.fillStyle = "#fbfaf4"; g.fillRect(0, 0, 256, 384); g.strokeStyle = "#c8202a"; g.lineWidth = 14; g.strokeRect(14, 14, 228, 356);
    g.fillStyle = "#d5d0c4"; g.beginPath(); g.arc(128, 56, 20, 0, 6.28); g.fill(); g.fillStyle = "#8a8a8a"; g.beginPath(); g.arc(128, 56, 11, 0, 6.28); g.fill();
    g.save(); g.translate(128, 220); g.rotate(-Math.PI / 2); g.fillStyle = "#c8202a"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "SOLD", 0, 0, 150, 300, LAT, "900"); g.restore(); });
}
function sonarTex() {
  return ctex("wl_sonar", 256, 192, (g, r) => { const gr = g.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, "#0b2a5a"); gr.addColorStop(1, "#06142c"); g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
    g.fillStyle = "#3fa2ff"; for (let x = 0; x < 256; x += 2) { const y = 120 + Math.sin(x * 0.05) * 14 + r() * 4; g.fillRect(x, y, 2, 192 - y); }
    g.fillStyle = "#ffb52a"; for (let x = 0; x < 256; x += 2) { const y = 120 + Math.sin(x * 0.05) * 14; g.fillRect(x, y - 4, 2, 5); }
    for (const [x, y] of [[70, 60], [150, 88], [196, 50]]) { g.fillStyle = "#ff4a3a"; g.beginPath(); g.arc(x, y, 6, 0, 6.28); g.fill(); g.fillStyle = "#ffe14a"; g.beginPath(); g.arc(x, y, 3, 0, 6.28); g.fill(); }
    g.fillStyle = "#fff"; g.font = `800 22px ${LAT}`; g.fillText("12.4 ft", 10, 24); g.fillText("58°F", 190, 24); });
}
function coolerTex() {
  return ctex("wl_cooler", 512, 128, (g) => { g.fillStyle = "#f4f4f0"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#1d5fa8"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "FROSTLINE 45", 256, 64, 64, 460, LAT, "900"); });
}
function canvasTex() {
  return ctex("wl_canvas", 256, 256, (g, r) => { for (let x = 0; x < 256; x += 32) { g.fillStyle = (x / 32) % 2 ? "#e9e2cf" : "#2c6e8f"; g.fillRect(x, 0, 32, 256); }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.06})`; g.fillRect(r() * 256, r() * 256, 2, 1); } });
}

// ---------------------------------------------------------------------------------------------------------------- props
function cleatGeo() {
  const base = new THREE.CapsuleGeometry(0.018, 0.08, 4, 10); base.rotateZ(Math.PI / 2); base.scale(1, 0.6, 1.1); base.translate(0, 0.012, 0);
  const post1 = new THREE.CylinderGeometry(0.012, 0.016, 0.04, 10); post1.translate(-0.03, 0.03, 0);
  const post2 = post1.clone(); post2.translate(0.06, 0, 0);
  const horn = new THREE.CapsuleGeometry(0.012, 0.2, 4, 10); horn.rotateZ(Math.PI / 2); horn.translate(0, 0.055, 0);
  return mergeGeometries([base, post1, post2, horn]);
}
export function cleat(p: THREE.Object3D, x: number, y: number, z: number, ry = 0) { const o = add(p, cleatGeo(), steel(), x, y, z); o.rotation.y = ry; return o; }
/** spinning rod: blank, cork, reel seat, reel, guides. Built along +y from the butt (origin) */
export function fishingRod(len = 2.1) {
  const g = new THREE.Group(), cork = mc("cork", () => new THREE.MeshStandardMaterial({ color: "#b8875a", roughness: 0.95 })), blank = mc("blank", () => new THREE.MeshPhysicalMaterial({ color: "#1d2b3e", roughness: 0.3, clearcoat: 1 }));
  add(g, new THREE.CylinderGeometry(0.0095, 0.012, 0.36, 12).translate(0, 0.18, 0), cork, 0, 0, 0, true);
  add(g, new THREE.CylinderGeometry(0.0075, 0.0085, 0.1, 12).translate(0, 0.41, 0), blackPl());
  add(g, new THREE.CylinderGeometry(0.009, 0.0095, 0.12, 12).translate(0, 0.52, 0), cork);
  add(g, new THREE.CylinderGeometry(0.0013, 0.0068, len - 0.58, 8).translate(0, 0.58 + (len - 0.58) / 2, 0), blank);
  // guides: rings on little feet, shrinking toward the tip (on the -z side, reel side)
  for (let i = 0; i < 6; i++) { const t = i / 5, y = 0.85 + t * (len - 0.95), r = lerp(0.016, 0.004, Math.pow(t, 0.6));
    const ring = add(g, new THREE.TorusGeometry(r, 0.0014, 5, 14), steel(), 0, y, -r - 0.006, false); ring.rotation.x = Math.PI / 2;
    add(g, rod(new THREE.Vector3(0, y - 0.01, 0), new THREE.Vector3(0, y, -0.006), 0.001), steel(), 0, 0, 0, false); }
  // spinning reel under the seat
  const reel = new THREE.Group(); reel.position.set(0, 0.42, -0.012); g.add(reel);
  add(reel, new THREE.BoxGeometry(0.008, 0.05, 0.03).translate(0, 0, -0.03), blackPl());
  const body = add(reel, new THREE.CylinderGeometry(0.025, 0.028, 0.05, 18), mc("reelg", () => new THREE.MeshStandardMaterial({ color: "#3a3f46", metalness: 0.6, roughness: 0.35 }))); body.rotation.x = 0; body.position.set(0, 0.02, -0.065);
  add(reel, new THREE.CylinderGeometry(0.022, 0.022, 0.03, 18), mc("spool", () => new THREE.MeshStandardMaterial({ color: "#b9c0c8", metalness: 0.9, roughness: 0.25 })), 0, 0.058, -0.065);
  add(reel, new THREE.CylinderGeometry(0.0205, 0.0205, 0.022, 18), mc("mono", () => new THREE.MeshStandardMaterial({ color: "#e9e3c8", roughness: 0.5 })), 0, 0.058, -0.065);
  const bail = add(reel, new THREE.TorusGeometry(0.028, 0.0015, 5, 16, Math.PI), steel(), 0, 0.072, -0.065); bail.rotation.x = Math.PI / 2;
  add(reel, rod(new THREE.Vector3(0.026, 0.02, -0.065), new THREE.Vector3(0.06, 0.03, -0.065), 0.0025), steel());
  add(reel, new THREE.CylinderGeometry(0.006, 0.006, 0.02, 10).rotateZ(Math.PI / 2).translate(0.07, 0.03, -0.065), blackPl());
  g.userData.tip = new THREE.Vector3(0, len, 0); return g;
}
function cooler() {
  const g = new THREE.Group(), W = 0.62, D = 0.38, H = 0.4;
  add(g, rbox(W, H - 0.06, D, 0.04), gel("#f3f3ef", 0.4), 0, (H - 0.06) / 2, 0);
  add(g, rbox(W + 0.01, 0.07, D + 0.01, 0.03), gel("#1d5fa8", 0.35), 0, H - 0.03, 0);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshStandardMaterial({ map: coolerTex(), roughness: 0.5 })); lab.position.set(0, 0.22, D / 2 + 0.002); lab.userData.noInk = true; g.add(lab);
  for (const s of [-1, 1]) { add(g, tube([new THREE.Vector3(s * W / 2, 0.24, -0.08), new THREE.Vector3(s * (W / 2 + 0.03), 0.2, 0), new THREE.Vector3(s * W / 2, 0.24, 0.08)], 0.008, 10, 6), ropeMat("#2a2a2a"));
    add(g, new THREE.BoxGeometry(0.04, 0.05, 0.012), blackPl(), s * 0.18, H - 0.06, D / 2 + 0.006); }
  return g;
}
/** folding deck chair: aluminium frame, striped canvas sling, wooden armrests. Faces +z, seat front edge at z = 0.22 */
export function deckChair() {
  const g = new THREE.Group(), a = alu(), wood = mc("teak", () => new THREE.MeshStandardMaterial({ color: "#9a6a3e", roughness: 0.6 }));
  const cm = mc("canvas", () => new THREE.MeshStandardMaterial({ map: canvasTex(), roughness: 0.92, side: THREE.DoubleSide }));
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (const s of [-1, 1]) { const x = s * 0.27;
    add(g, rod(V(x, 0, 0.24), V(x, 0.62, -0.2), 0.011), a); add(g, rod(V(x, 0, -0.22), V(x, 0.36, 0.12), 0.011), a);
    add(g, rod(V(x, 0.3, -0.18), V(x, 0.31, 0.24), 0.011), a);
    add(g, new THREE.BoxGeometry(0.06, 0.025, 0.44), wood, x, 0.48, 0.02); add(g, rod(V(x, 0.31, 0.2), V(x, 0.47, 0.2), 0.009), a); }
  // sling: seat sags, back leans
  const seat = new THREE.PlaneGeometry(0.52, 0.42, 6, 6); seat.rotateX(-Math.PI / 2); { const p = seat.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, -0.04 * (1 - (x / 0.26) ** 2) * (1 - (z / 0.21) ** 2)); } seat.computeVertexNormals(); }
  add(g, seat, cm, 0, 0.32, 0.03);
  const back = new THREE.PlaneGeometry(0.52, 0.5, 6, 6); { const p = back.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, -0.035 * (1 - (x / 0.26) ** 2)); } back.computeVertexNormals(); }
  const b = add(g, back, cm, 0, 0.56, -0.12); b.rotation.x = -0.42;
  add(g, rod(V(-0.27, 0.62, -0.2), V(0.27, 0.62, -0.2), 0.011), a); add(g, rod(V(-0.27, 0.31, 0.24), V(0.27, 0.31, 0.24), 0.011), a);
  return g;
}

// ------------------------------------------------------------------------------------------------------------- outboard
function outboard() {
  const M = new THREE.Group();   // pivot = transom clamp top, +x forward (toward the boat); motor hangs at -x
  const cowlM = mc("cowl", () => new THREE.MeshPhysicalMaterial({ color: "#1b1d21", roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }));
  const lowM = mc("cowlLow", () => new THREE.MeshPhysicalMaterial({ color: "#2b2e33", roughness: 0.35, clearcoat: 0.6 }));
  const legM = mc("leg", () => new THREE.MeshPhysicalMaterial({ color: "#26292d", roughness: 0.3, clearcoat: 0.8 }));
  // clamp bracket + swivel
  add(M, rbox(0.14, 0.3, 0.32, 0.02), galv(), 0.02, -0.12, 0); add(M, new THREE.CylinderGeometry(0.03, 0.03, 0.36, 12).rotateX(Math.PI / 2), steel(), -0.05, 0, 0);
  add(M, rbox(0.14, 0.42, 0.2, 0.04), legM, -0.13, -0.08, 0);
  // power head: lower cowl, upper cowl (rounded), split line, intake vents
  const up = new THREE.SphereGeometry(1, 28, 18); up.scale(0.36, 0.26, 0.23); { const p = up.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) p.setY(i, y * 0.3); const x = p.getX(i); p.setX(i, x * (1 + 0.15 * Math.max(0, y / 0.26))); } up.computeVertexNormals(); }
  add(M, up, cowlM, -0.34, 0.42, 0);
  add(M, rbox(0.66, 0.3, 0.44, 0.1), lowM, -0.34, 0.27, 0);
  add(M, rbox(0.68, 0.025, 0.455, 0.012), mc("trimSilver", () => new THREE.MeshStandardMaterial({ color: "#a8adb3", metalness: 0.8, roughness: 0.3 })), -0.34, 0.41, 0);
  for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), new THREE.MeshStandardMaterial({ map: cowlTex(), transparent: true, roughness: 0.3 }));
    d.position.set(-0.36, 0.46, s * 0.232); d.rotation.y = s > 0 ? 0 : Math.PI; d.userData.noInk = true; M.add(d);
    for (let i = 0; i < 4; i++) add(M, new THREE.BoxGeometry(0.1, 0.008, 0.01), blackPl(), -0.6 + 0.01 * i, 0.5 + i * 0.022, s * 0.2, false); }
  // midsection + shaft down to the anti-cavitation plate, gearcase torpedo, skeg, prop
  const shaft = new THREE.Shape(); shaft.moveTo(-0.1, 0); shaft.lineTo(0.1, 0); shaft.lineTo(0.07, -0.62); shaft.lineTo(-0.07, -0.62); shaft.closePath();
  const sg = new THREE.ExtrudeGeometry(shaft, { depth: 0.12, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 }); sg.translate(0, 0, -0.06);
  add(M, sg, legM, -0.36, 0.14, 0);
  add(M, rbox(0.5, 0.012, 0.3, 0.006), legM, -0.38, -0.5, 0);   // anti-ventilation plate
  const torp = new THREE.CapsuleGeometry(0.055, 0.32, 6, 14); torp.rotateZ(Math.PI / 2); add(M, torp, legM, -0.36, -0.6, 0);
  const skeg = new THREE.Shape(); skeg.moveTo(0, 0); skeg.lineTo(0.16, 0); skeg.lineTo(0.06, -0.16); skeg.lineTo(-0.02, -0.16); skeg.closePath();
  add(M, new THREE.ExtrudeGeometry(skeg, { depth: 0.012, bevelEnabled: false }).translate(-0.5, -0.63, -0.006), legM);
  // prop: hub + three twisted blades
  const prop = new THREE.Group(); prop.position.set(-0.58, -0.6, 0); M.add(prop);
  add(prop, new THREE.CylinderGeometry(0.035, 0.045, 0.12, 14).rotateZ(Math.PI / 2), alu());
  add(prop, new THREE.ConeGeometry(0.035, 0.05, 14).rotateZ(Math.PI / 2).translate(-0.085, 0, 0), alu());
  const bs = new THREE.Shape(); bs.moveTo(0, -0.03); bs.bezierCurveTo(0.08, -0.06, 0.17, -0.05, 0.18, 0.0); bs.bezierCurveTo(0.17, 0.05, 0.08, 0.05, 0, 0.03); bs.closePath();
  for (let i = 0; i < 3; i++) { const bg = new THREE.ShapeGeometry(bs, 8); { const p = bg.attributes.position; for (let j = 0; j < p.count; j++) { const r = p.getX(j), w = p.getY(j), a = 0.55 + r * 1.2; p.setXYZ(j, w * Math.sin(a) * 0.9, r, w * Math.cos(a)); } bg.computeVertexNormals(); }
    const b = add(prop, bg, mc("propM", () => new THREE.MeshStandardMaterial({ color: "#aab0b7", metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide })), 0, 0, 0);
    b.rotation.x = (i * Math.PI * 2) / 3; b.position.x = 0.0; }
  // trim ram + steering tube + hoses forward over the transom
  add(M, rod(new THREE.Vector3(0.02, -0.25, 0), new THREE.Vector3(-0.16, -0.02, 0), 0.022), steel());
  add(M, tube([new THREE.Vector3(-0.15, 0.2, 0.1), new THREE.Vector3(0.1, 0.3, 0.12), new THREE.Vector3(0.4, 0.25, 0.1), new THREE.Vector3(0.7, 0.05, 0.12)], 0.016, 16, 6), rubber());
  add(M, tube([new THREE.Vector3(-0.15, 0.2, -0.05), new THREE.Vector3(0.1, 0.32, -0.04), new THREE.Vector3(0.4, 0.27, -0.06), new THREE.Vector3(0.7, 0.06, -0.08)], 0.012, 16, 6), mc("hoseGrey", () => new THREE.MeshStandardMaterial({ color: "#5a5e64", roughness: 0.7 })));
  M.userData.prop = prop; return M;
}

// ----------------------------------------------------------------------------------------------------------------- boat
export type BoatName = "tape" | "winter" | "blank";
export type BoatApi = { setName: (n: BoatName) => void; setSold: (on: boolean) => void; setSnow: (k: number) => void; setTilt: (a: number) => void;
  setChair: (on: boolean) => void; setRods: (on: boolean) => void; update: (t: number, swing?: number) => void;
  ronSeat: THREE.Vector3; rodGrip: THREE.Object3D; lineTip: THREE.Object3D; bobber: THREE.Object3D; cleats: Record<string, THREE.Vector3> };
export type BoatOpts = { name?: BoatName; sold?: boolean; snow?: number; chair?: boolean; rods?: boolean; tilt?: number };

export function makeBoat(o: BoatOpts = {}): THREE.Group {
  const B = new THREE.Group(); B.name = "ronBoat";
  const hull = hullGeos(), white = gel("#f4f4f1"), navy = gel(NAVY, 0.14);
  add(B, hull.bottom, white); add(B, hull.top, navy);
  // the transom fan is wound inward: draw it from both sides, or it vanishes from astern and shows the white liner behind it
  { const nv = navy.clone(); nv.side = THREE.DoubleSide; add(B, hull.transom, nv); }
  // boot stripe at the chine and a white pinstripe under the gunwale
  const stripeAt = (yOff: number, r: number, mat: THREE.Material) => { for (const s of [1, -1]) { const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 30; i++) { const k = Math.min(0.985, i / 30); const sc = section(k), pt = sc.pts[sc.pts.length - 1 - yOff]; pts.push(new THREE.Vector3(px(k, pt[1], sc.pts[0][1]), pt[1] - 0.002, s * (pt[0] + 0.004))); }
    add(B, tube(pts, r, 60, 5), mat, 0, 0, 0, false); } };
  stripeAt(1, 0.008, white); stripeAt(5, 0.006, gel("#c8202a", 0.2));
  // rub rail along the sheer (black vinyl with a stainless insert)
  for (const s of [1, -1]) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const k = Math.min(0.995, Math.pow(i / 40, 0.9)); pts.push(new THREE.Vector3(sheerX(k), sheerY(k) - 0.02, s * (gunwaleZ(k) + 0.012))); }
    add(B, tube(pts, 0.024, 80, 8), blackPl()); add(B, tube(pts.map((p) => p.clone().add(new THREE.Vector3(0, 0, s * 0.02))), 0.008, 80, 6), steel()); }
  // gunwale cap + inner coaming + deck (cockpit liner)
  const capM = gel("#ecece8", 0.3), linerM = gel("#e2e3e0", 0.35), CW = 0.13;
  { const pos: number[] = [], idx: number[] = [], inner: number[] = [], iidx: number[] = [], N = 40;
    for (let i = 0; i <= N; i++) { const k = Math.min(0.995, i / N), x = sheerX(k), y = sheerY(k), zo = gunwaleZ(k) + 0.005, zi = Math.max(0.02, zo - CW);
      pos.push(x, y, zo, x, y + 0.012, zi, x, y + 0.012, -zi, x, y, -zo);
      inner.push(x, y, zi, x, BOAT.deck, zi - 0.01, x, BOAT.deck, -zi + 0.01, x, y, -zi); }
    for (let i = 0; i < N; i++) { const a = i * 4, b = a + 4; idx.push(a, b, a + 1, a + 1, b, b + 1, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3); iidx.push(a, a + 1, b, b, a + 1, b + 1, a + 3, b + 3, a + 2, a + 2, b + 3, b + 2); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); cg.setIndex(idx); cg.computeVertexNormals(); add(B, cg, capM);
    const ig = new THREE.BufferGeometry(); ig.setAttribute("position", new THREE.Float32BufferAttribute(inner, 3)); ig.setIndex(iidx); ig.computeVertexNormals(); add(B, ig, linerM);
    // deck: plan polygon inside the coaming up to the casting-deck step
    const sh = new THREE.Shape(), KD = 0.74; for (let i = 0; i <= 20; i++) { const k = 0.01 + (KD - 0.01) * (i / 20); const z = Math.max(0.02, gunwaleZ(k) - CW - 0.01); if (i === 0) sh.moveTo(sheerX(k), z); else sh.lineTo(sheerX(k), z); }
    for (let i = 20; i >= 0; i--) { const k = 0.01 + (KD - 0.01) * (i / 20); sh.lineTo(sheerX(k), -Math.max(0.02, gunwaleZ(k) - CW - 0.01)); }
    const dg = new THREE.ShapeGeometry(sh, 2); dg.rotateX(Math.PI / 2); { const p = dg.attributes.position, uv: number[] = []; for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / 1.2, p.getZ(i) / 1.2); dg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); }
    dg.computeVertexNormals(); if (dg.attributes.normal.getY(0) < 0) dg.scale(1, -1, 1);
    add(B, dg, nonskid(), 0, BOAT.deck, 0);
    // raised casting deck forward with a riser face and two hatch lids
    const bsh = new THREE.Shape(); for (let i = 0; i <= 16; i++) { const k = KD + (0.97 - KD) * (i / 16); const z = Math.max(0.015, gunwaleZ(k) - CW - 0.01); if (i === 0) bsh.moveTo(sheerX(k), z); else bsh.lineTo(sheerX(k), z); }
    for (let i = 16; i >= 0; i--) { const k = KD + (0.97 - KD) * (i / 16); bsh.lineTo(sheerX(k), -Math.max(0.015, gunwaleZ(k) - CW - 0.01)); }
    const bdg = new THREE.ExtrudeGeometry(bsh, { depth: 0.36, bevelEnabled: false }); bdg.rotateX(Math.PI / 2); bdg.translate(0, 0.36, 0); { const p = bdg.attributes.position, uv: number[] = []; for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / 1.2, (p.getZ(i) + p.getY(i)) / 1.2); bdg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); }
    add(B, bdg, nonskid(), 0, BOAT.deck, 0);
    for (const s of [-1, 1]) { add(B, rbox(0.55, 0.012, 0.42, 0.04), linerM, sheerX(0.82), BOAT.deck + 0.367, s * 0.3); add(B, new THREE.BoxGeometry(0.08, 0.01, 0.025), steel(), sheerX(0.82) - 0.22, BOAT.deck + 0.375, s * 0.3); }
  }
  // inner transom + rear bench with cushions
  const xT = sheerX(0) + 0.12;
  add(B, rbox(0.12, sheerY(0) - BOAT.deck, 2 * (gunwaleZ(0) - CW) - 0.02, 0.02), linerM, xT, (sheerY(0) + BOAT.deck) / 2, 0);
  add(B, rbox(0.5, 0.36, 1.7, 0.03), linerM, xT + 0.3, BOAT.deck + 0.18, 0); add(B, rbox(0.46, 0.09, 1.62, 0.04), vinyl("#e9e4d6"), xT + 0.3, BOAT.deck + 0.405, 0);
  add(B, rbox(0.1, 0.32, 1.62, 0.04), vinyl("#e9e4d6"), xT + 0.08, BOAT.deck + 0.6, 0);
  // centre console
  const CX = 0.35, CON = new THREE.Group(); CON.position.set(CX, BOAT.deck, 0); B.add(CON);
  add(CON, rbox(0.82, 0.92, 0.8, 0.07), linerM, 0, 0.46, 0);
  const dash = add(CON, rbox(0.5, 0.06, 0.78, 0.03), gel("#2a2d31", 0.4), 0.22, 0.98, 0); dash.rotation.z = -0.5;
  add(CON, rbox(0.84, 0.04, 0.82, 0.02), capM, 0, 0.93, 0);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.16), new THREE.MeshBasicMaterial({ map: sonarTex(), toneMapped: true })); scr.position.set(0.21, 1.03, -0.12); scr.rotation.set(0, -Math.PI / 2, 0); scr.rotateX(-0.5); scr.userData.noInk = true; CON.add(scr);
  add(CON, rbox(0.03, 0.18, 0.26, 0.01), blackPl(), 0.205, 1.02, -0.12).rotation.z = -0.5;
  // steering wheel on a tilt helm
  const wheel = new THREE.Group(); wheel.position.set(0.12, 1.07, 0.16); wheel.rotation.z = 0.95; CON.add(wheel);
  add(wheel, new THREE.TorusGeometry(0.17, 0.014, 8, 32).rotateX(Math.PI / 2), steel()); add(wheel, new THREE.CylinderGeometry(0.035, 0.035, 0.05, 14), steel());
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(wheel, rod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17), 0.006), steel()); }
  add(CON, new THREE.CylinderGeometry(0.03, 0.03, 0.14, 12).rotateZ(Math.PI / 2 - 0.95), blackPl(), 0.16, 1.03, 0.16);
  // throttle box + lever, compass dome, switch panel
  add(CON, rbox(0.14, 0.1, 0.06, 0.02), gel("#2a2d31", 0.4), 0.0, 0.85, 0.43); add(CON, rod(new THREE.Vector3(0.0, 0.88, 0.47), new THREE.Vector3(0.07, 1.02, 0.47), 0.008), steel());
  add(CON, new THREE.SphereGeometry(0.02, 10, 8), blackPl(), 0.08, 1.03, 0.47);
  add(CON, new THREE.SphereGeometry(0.06, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mc("compass", () => new THREE.MeshPhysicalMaterial({ color: "#1d2733", roughness: 0.05, transmission: 0.3, clearcoat: 1 })), 0.26, 1.08, 0.12);
  for (let i = 0; i < 5; i++) add(CON, new THREE.BoxGeometry(0.02, 0.012, 0.03), i % 2 ? mc("swR", () => new THREE.MeshStandardMaterial({ color: "#c8202a", roughness: 0.4 })) : blackPl(), 0.27, 0.99, -0.32 + i * 0.045).rotation.z = -0.5;
  // windshield: three tinted acrylic panels in a black frame, grab rail
  const ws = mc("ws", () => new THREE.MeshPhysicalMaterial({ color: "#5d7486", roughness: 0.04, transparent: true, opacity: 0.38, clearcoat: 1, envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false }));
  const wsPts: [number, number][] = [[0.34, -0.38], [0.42, -0.18], [0.44, 0], [0.42, 0.18], [0.34, 0.38]];
  for (let i = 0; i < 4; i++) { const [x1, z1] = wsPts[i], [x2, z2] = wsPts[i + 1]; const g = new THREE.BufferGeometry(), H = 0.36, lean = 0.22;
    g.setAttribute("position", new THREE.Float32BufferAttribute([x1, 0.95, z1, x2, 0.95, z2, x1 - lean, 0.95 + H, z1 * 0.92, x2 - lean, 0.95 + H, z2 * 0.92], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.computeVertexNormals();
    const w = add(CON, g, ws, 0, 0, 0, false); w.renderOrder = 3;
    add(CON, rod(new THREE.Vector3(x1 - lean, 0.95 + H, z1 * 0.92), new THREE.Vector3(x2 - lean, 0.95 + H, z2 * 0.92), 0.008), blackPl()); }
  add(CON, tube([new THREE.Vector3(-0.38, 0.93, -0.38), new THREE.Vector3(-0.3, 1.25, -0.36), new THREE.Vector3(0.1, 1.33, -0.36), new THREE.Vector3(0.1, 1.33, 0.36), new THREE.Vector3(-0.3, 1.25, 0.36), new THREE.Vector3(-0.38, 0.93, 0.38)], 0.013, 40, 8), steel());
  // front console seat cushion
  add(CON, rbox(0.3, 0.42, 0.7, 0.05), linerM, 0.55, 0.21, 0); add(CON, rbox(0.3, 0.08, 0.68, 0.035), vinyl("#e9e4d6"), 0.55, 0.46, 0);
  // leaning post with backrest and a 4-rod "rocket launcher"
  const LP = new THREE.Group(); LP.position.set(-0.62, BOAT.deck, 0); B.add(LP);
  for (const s of [-1, 1]) { add(LP, rod(new THREE.Vector3(0, 0, s * 0.3), new THREE.Vector3(0, 0.95, s * 0.3), 0.022), alu()); add(LP, new THREE.BoxGeometry(0.12, 0.012, 0.12), alu(), 0, 0.006, s * 0.3); }
  add(LP, rod(new THREE.Vector3(0, 0.95, -0.3), new THREE.Vector3(0, 0.95, 0.3), 0.022), alu()); add(LP, rod(new THREE.Vector3(0, 0.55, -0.3), new THREE.Vector3(0, 0.55, 0.3), 0.02), alu());
  add(LP, rbox(0.14, 0.3, 0.68, 0.05), vinyl("#e9e4d6"), -0.03, 0.8, 0); add(LP, rbox(0.4, 0.07, 0.68, 0.03), vinyl("#e9e4d6"), 0.12, 0.6, 0);
  const rods = new THREE.Group(); B.add(rods);
  for (let i = 0; i < 4; i++) { const z = -0.27 + i * 0.18; add(LP, new THREE.CylinderGeometry(0.022, 0.022, 0.18, 12), alu(), -0.02, 1.02, z);
    const r = fishingRod(2.0 + (i % 2) * 0.2); r.position.set(-0.62 - 0.02, BOAT.deck + 0.95, z); r.rotation.z = 0.05 * (i - 1.5); rods.add(r); }
  // cooler in front of the leaning post (doubles as a seat), life jacket on the bench
  const cl = cooler(); cl.position.set(-0.2, BOAT.deck, 0); cl.rotation.y = Math.PI / 2; B.add(cl);
  // stainless bow rail on stanchions
  for (const s of [-1, 1]) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 12; i++) { const k = 0.6 + 0.385 * (i / 12); pts.push(new THREE.Vector3(sheerX(k), sheerY(k) + 0.26, s * Math.max(0, gunwaleZ(k) - 0.06))); }
    pts.push(new THREE.Vector3(sheerX(0.995) - 0.02, sheerY(0.995) + 0.26, 0)); add(B, tube(pts, 0.012, 40, 8), steel());
    for (const k of [0.62, 0.76, 0.9]) add(B, rod(new THREE.Vector3(sheerX(k), sheerY(k), s * (gunwaleZ(k) - 0.06)), new THREE.Vector3(sheerX(k), sheerY(k) + 0.26, s * (gunwaleZ(k) - 0.06)), 0.011), steel()); }
  // cleats (stern pair, spring pair, bow), navigation lights, bow eye
  const cleats: Record<string, THREE.Vector3> = {};
  for (const [nm, k, s] of [["sternP", 0.05, -1], ["sternS", 0.05, 1], ["midP", 0.5, -1], ["midS", 0.5, 1]] as [string, number, number][]) {
    const z = s * (gunwaleZ(k) - CW / 2), y = sheerY(k) + 0.012; cleat(B, sheerX(k), y, z); cleats[nm] = new THREE.Vector3(sheerX(k), y + 0.05, z); }
  cleat(B, sheerX(0.95), sheerY(0.95) + 0.012, 0, Math.PI / 2); cleats.bow = new THREE.Vector3(sheerX(0.95), sheerY(0.95) + 0.06, 0);
  for (const s of [-1, 1]) add(B, new THREE.SphereGeometry(0.03, 10, 8, 0, Math.PI), mc("nav" + s, () => new THREE.MeshPhysicalMaterial({ color: s > 0 ? "#1fae4a" : "#d3202a", roughness: 0.1, transmission: 0.2, emissive: s > 0 ? "#0a4" : "#a00", emissiveIntensity: 0.3 })), sheerX(0.93), sheerY(0.93) + 0.03, s * (gunwaleZ(0.93) - 0.03));
  add(B, new THREE.TorusGeometry(0.03, 0.007, 6, 14).rotateY(Math.PI / 2), steel(), px(0.985, 0.25, keelY(0.985)) + 0.01, 0.25, 0);
  add(B, new THREE.CylinderGeometry(0.008, 0.008, 0.9, 8), steel(), sheerX(0.02) + 0.1, sheerY(0.02) + 0.45, 0.8);   // stern all-round light pole
  add(B, new THREE.SphereGeometry(0.03, 10, 8), mc("navW", () => new THREE.MeshPhysicalMaterial({ color: "#f4f4f4", roughness: 0.1, transmission: 0.3 })), sheerX(0.02) + 0.1, sheerY(0.02) + 0.92, 0.8);
  // outboard on the transom
  const mot = outboard(); const mx = px(0, sheerY(0), keelY(0)); mot.position.set(mx - 0.02, sheerY(0) - 0.02, 0); B.add(mot);
  // transom lettering: painted WINTER (on the transom, both sides of the motor's shadow line, readable from a 3/4 view) and
  // the same name on both aft hull sides; masking tape NAME? in the same places
  const nameMat = new THREE.MeshStandardMaterial({ map: winterTex(), transparent: true, roughness: 0.25, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });
  const tapeMat = new THREE.MeshStandardMaterial({ map: tapeTex(), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });
  const lean = Math.atan(0.2), winter = new THREE.Group(), tape = new THREE.Group(); B.add(winter, tape);
  // transom name on the starboard half: clear of the motor leg from the starboard quarter
  const yT = 0.42, zT = 0.5; const xTr = px(0, yT, keelY(0)) - 0.004;
  for (const [g, m, w, h] of [[winter, nameMat, 0.8, 0.2], [tape, tapeMat, 0.72, 0.226]] as [THREE.Group, THREE.Material, number, number][]) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); t.position.set(xTr, yT, zT); t.rotation.set(0, -Math.PI / 2, 0); t.rotateX(-lean); t.renderOrder = 2; t.userData.noInk = true; g.add(t);
    for (const s of [1, -1]) { const k = 0.14, sc = section(k), top = sc.pts[sc.pts.length - 3]; const hs = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.35, h * 1.35), m);
      hs.position.set(px(k, top[1], sc.pts[0][1]) - 0.0, top[1] + 0.02, s * (top[0] + 0.012)); hs.rotation.y = s > 0 ? 0 : Math.PI; hs.rotateX(s * 0.0); hs.renderOrder = 2; hs.userData.noInk = true; g.add(hs); } }
  // the motor sits in front of the name: move the transom name below the cowl, above the leg's widest part
  // SOLD tag on a string from the starboard bow rail
  const tagPivot = new THREE.Group(), kT = 0.8; tagPivot.position.set(sheerX(kT), sheerY(kT) + 0.26, gunwaleZ(kT) - 0.06); B.add(tagPivot);
  add(tagPivot, rod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.16, 0), 0.0012), mc("string", () => new THREE.MeshStandardMaterial({ color: "#c8202a", roughness: 0.8 })), 0, 0, 0, false);
  const tag = new THREE.Mesh(tagGeo(), mc("soldM", () => new THREE.MeshStandardMaterial({ map: soldTex(), roughness: 0.7 })));
  tag.position.set(0, -0.16 - 0.12, 0); tag.castShadow = true; tag.receiveShadow = true; tag.userData.noInk = true; tagPivot.add(tag);
  // deck chair + Ron's rod with the line out to a bobber (starboard, aft deck)
  const chair = deckChair(); chair.position.set(-1.45, BOAT.deck, 0.18); B.add(chair);
  const lake = new THREE.Group(); B.add(lake);
  const myRod = fishingRod(2.3); const rh = new THREE.Vector3(-1.05, sheerY(0.32) + 0.01, gunwaleZ(0.32) - 0.05);
  add(lake, new THREE.CylinderGeometry(0.022, 0.02, 0.2, 12), steel(), rh.x, rh.y - 0.05, rh.z);   // empty flush rod holder
  // Ron's rod is held: the grip sits over his right thigh (chair at x -1.45; his right is -x when he faces +z), the blank
  // points out over the starboard gunwale and up. rodGrip: x axis along the rod (the actor hand socket's grip axis).
  const gripP = new THREE.Vector3(-1.62, BOAT.deck + 0.47, 0.44), rodDir = new THREE.Vector3(-0.12, 0.52, 0.85).normalize();
  myRod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rodDir); myRod.position.copy(gripP).addScaledVector(rodDir, -0.3); lake.add(myRod); myRod.updateMatrix();
  const rodGrip = new THREE.Object3D(); rodGrip.position.copy(gripP); rodGrip.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), rodDir); lake.add(rodGrip);
  const tipObj = new THREE.Object3D(); tipObj.position.copy((myRod.userData.tip as THREE.Vector3).clone().applyMatrix4(myRod.matrix)); lake.add(tipObj);
  const bob = new THREE.Group(); bob.position.set(tipObj.position.x - 0.6, 0.0, tipObj.position.z + 1.9); lake.add(bob);
  add(bob, new THREE.SphereGeometry(0.035, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mc("bobR", () => new THREE.MeshPhysicalMaterial({ color: "#d81e26", roughness: 0.3, clearcoat: 1 })), 0, 0.0, 0);
  add(bob, new THREE.SphereGeometry(0.035, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mc("bobW", () => new THREE.MeshPhysicalMaterial({ color: "#f4f4f0", roughness: 0.3, clearcoat: 1 })), 0, 0.0, 0);
  add(bob, new THREE.CylinderGeometry(0.004, 0.004, 0.06, 6), blackPl(), 0, 0.05, 0);
  const lineMat = mc("line", () => new THREE.MeshBasicMaterial({ color: "#f2efe4", transparent: true, opacity: 0.75 }));
  const lineMesh = new THREE.Mesh(new THREE.BufferGeometry(), lineMat); lineMesh.userData.noInk = true; lake.add(lineMesh);
  const ronSeat = new THREE.Vector3(-1.45, BOAT.deck, 0.18);
  // snow (winter variant): deck blanket, gunwale caps, console top, cooler lid, cowl, casting deck, transom dusting
  const SN = new THREE.Group(); B.add(SN); const smt = snowMat();
  const deckSnow = add(SN, rbox(3.7, 0.2, 1.75, 0.08), smt, -0.6, BOAT.deck, 0); deckSnow.userData.base = BOAT.deck;
  const castSnow = add(SN, rbox(1.2, 0.2, 1.4, 0.08), smt, sheerX(0.84), BOAT.deck + 0.36, 0); castSnow.userData.base = BOAT.deck + 0.36;
  for (const s of [1, -1]) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 24; i++) { const k = 0.02 + 0.95 * (i / 24); pts.push(new THREE.Vector3(sheerX(k), sheerY(k) + 0.02, s * (gunwaleZ(k) - CW / 2))); }
    const g = tube(pts, 0.06, 48, 8); g.scale(1, 0.5, 1); const m = add(SN, g, smt); m.userData.flat = 1; }
  const conSnow = add(SN, rbox(0.86, 0.2, 0.84, 0.08), smt, CX, BOAT.deck + 0.95, 0); conSnow.userData.base = BOAT.deck + 0.95;
  const coolSnow = add(SN, rbox(0.4, 0.2, 0.64, 0.08), smt, -0.2, BOAT.deck + 0.4, 0); coolSnow.userData.base = BOAT.deck + 0.4;
  const benchSnow = add(SN, rbox(0.48, 0.2, 1.64, 0.08), smt, xT + 0.3, BOAT.deck + 0.45, 0); benchSnow.userData.base = BOAT.deck + 0.45;
  const cowlSnow = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), smt); cowlSnow.scale.set(0.3, 0.05, 0.19); cowlSnow.position.set(-0.34, 0.6, 0); cowlSnow.castShadow = true; cowlSnow.userData.noInk = true; mot.add(cowlSnow);
  const lpSnow = add(SN, rbox(0.42, 0.2, 0.7, 0.06), smt, -0.5, BOAT.deck + 0.64, 0); lpSnow.userData.base = BOAT.deck + 0.64;
  // snow crust on the transom face (over the tape): a noise mask that fills in from the bottom edge of each strip upward
  const crustTex = ctex("wl_crust", 512, 256, (g, r) => { g.clearRect(0, 0, 512, 256); for (let i = 0; i < 2600; i++) { const x = r() * 512, y = r() * 256, a = 0.15 + 0.85 * (y / 256) ** 1.5 * r(); g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, y, 2 + r() * 7, 0, 6.28); g.fill(); }
    g.fillStyle = "rgba(255,255,255,0.95)"; for (let x = 0; x < 512; x += 4) { const h = 14 + r() * 10; g.fillRect(x, 0, 4, h); } });
  const crustMat = new THREE.MeshStandardMaterial({ map: crustTex, transparent: true, roughness: 0.8, alphaTest: 0.02, polygonOffset: true, polygonOffsetFactor: -6, depthWrite: false, opacity: 0 });
  const crust = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.62), crustMat); crust.position.set(xTr - 0.006, 0.45, 0); crust.rotation.set(0, -Math.PI / 2, 0); crust.rotateX(-lean); crust.renderOrder = 4; crust.userData.noInk = true; SN.add(crust);
  B.traverse((x) => { x.userData.noInk = true; });
  const flat: THREE.Mesh[] = []; SN.traverse((x) => { if ((x as THREE.Mesh).isMesh && x.userData.flat) flat.push(x as THREE.Mesh); });
  // -------- api
  let tilt = 0, snowK = 0;
  const api: BoatApi = {
    setName: (n) => { winter.visible = n === "winter"; tape.visible = n === "tape"; },
    setSold: (on) => { tagPivot.visible = on; },
    setSnow: (k) => { snowK = Math.max(0, Math.min(1, k)); SN.visible = snowK > 0.001; cowlSnow.visible = snowK > 0.001;
      for (const m of [deckSnow, castSnow, conSnow, coolSnow, benchSnow, lpSnow]) { const h = 0.2 * snowK * (m === deckSnow ? 1.1 : 0.9); m.scale.set(1, Math.max(0.01, h / 0.2), 1); m.position.y = m.userData.base + h / 2 - 0.01; }
      for (const m of flat) m.scale.set(1, Math.max(0.05, snowK), 1);
      cowlSnow.scale.y = 0.06 * snowK + 0.005; crustMat.opacity = sm(0.15, 0.9, snowK); crustMat.alphaTest = 0.02 + 0.6 * (1 - snowK); crustMat.needsUpdate = true; },
    setTilt: (a) => { tilt = a; mot.rotation.z = -a; },
    setChair: (on) => { chair.visible = on; },
    setRods: (on) => { lake.visible = on; },
    update: (t, swing = 0) => {
      // tag pendulum: natural swing of a 0.3 m pendulum (~0.9 Hz) plus a push
      const amp = 0.06 + swing; tagPivot.rotation.x = amp * Math.sin(t * 5.6) + 0.02 * Math.sin(t * 2.3 + 1); tagPivot.rotation.z = 0.5 * swing * Math.sin(t * 5.6 + 0.6) - swing * 0.4;
      tag.rotation.y = 0.35 * Math.sin(t * 1.7) + 0.2;
      // fishing line: sagging curve from the rod tip to the bobber; the bobber floats at the water line (world y = water)
      if (lake.visible) { const tip = tipObj.position, b = bob.position.clone(); b.y = bobberY(); bob.position.y = b.y; bob.rotation.z = 0.08 * Math.sin(t * 1.9);
        const pts: THREE.Vector3[] = []; for (let i = 0; i <= 20; i++) { const s = i / 20; const p = tip.clone().lerp(b, s); p.y -= Math.sin(Math.PI * s) * 0.35; pts.push(p); }
        lineMesh.geometry.dispose(); lineMesh.geometry = tube(pts, 0.0016, 30, 4); }
    },
    ronSeat, rodGrip, lineTip: tipObj, bobber: bob, cleats,
  };
  // the bobber sits on the water: the boat moves (bob), so compute the bobber's local y from the world water level 0
  const _w = new THREE.Vector3(), _m = new THREE.Matrix4();
  const bobberY = () => { B.updateMatrixWorld(); _w.set(bob.position.x, 0, bob.position.z).applyMatrix4(B.matrixWorld); _w.y = (B.userData.waterY as number) ?? 0; _m.copy(B.matrixWorld).invert(); return _w.applyMatrix4(_m).y + 0.012; };
  B.userData.api = api; B.userData.waterY = 0;
  api.setName(o.name ?? "tape"); api.setSold(o.sold ?? false); api.setSnow(o.snow ?? 0); api.setTilt(o.tilt ?? 0); api.setChair(o.chair ?? false); api.setRods(o.rods ?? false);
  void tilt; return B;
}
/** tag with a punched eyelet: rounded card */
function tagGeo() {
  const s = new THREE.Shape(), w = 0.09, h = 0.135, r = 0.02;
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - 0.04); s.lineTo(w - 0.04, h); s.lineTo(-w + 0.04, h); s.lineTo(-w, h - 0.04); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const hole = new THREE.Path(); hole.absarc(0, h - 0.035, 0.012, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }); g.translate(0, 0, -0.001);
  // UVs: map the card face to 0..1 so the SOLD print fills it
  const p = g.attributes.position, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + w) / (2 * w); uv.setXY(i, p.getZ(i) < -0.0005 ? 1 - u : u, (p.getY(i) + h) / (2 * h)); }
  g.clearGroups(); g.addGroup(0, g.index ? g.index.count : p.count, 0); return g;
}
/** calm-water motion: slow heave, roll and pitch (layered sines, no repeats in a shot) */
export function bobBoat(boat: THREE.Object3D, t: number, k = 1) {
  const base = (boat.userData.base ??= { y: boat.position.y, rx: boat.rotation.x, rz: boat.rotation.z }) as { y: number; rx: number; rz: number };
  boat.position.y = base.y + k * (0.022 * Math.sin(t * 1.25) + 0.012 * Math.sin(t * 2.07 + 1.1) + 0.006 * Math.sin(t * 3.3 + 0.4));
  boat.rotation.x = base.rx + k * (0.014 * Math.sin(t * 0.93 + 0.5) + 0.006 * Math.sin(t * 1.71 + 2.0));   // roll (about local x = length) in the boat's own frame
  boat.rotation.z = base.rz + k * (0.007 * Math.sin(t * 1.12 + 1.7) + 0.003 * Math.sin(t * 2.4));            // pitch
}

// -------------------------------------------------------------------------------------------------------------- trailer
export type TrailerApi = { roll: (a: number) => void; setSnow: (k: number) => void; setLights: (on: boolean) => void };
function plateTex() {
  return ctex("wl_plate", 512, 256, (g) => { g.fillStyle = "#f4f2ea"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "#1d3a6e"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 240);
    g.fillStyle = "#1d3a6e"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "NORTH COUNTY", 256, 44, 34, 420, LAT, "800"); g.fillStyle = "#121212"; fit(g, "TRL 4821", 256, 140, 120, 460, LAT, "900"); g.fillStyle = "#1d3a6e"; fit(g, "TRAILER", 256, 220, 28, 300, LAT, "800"); });
}
function wheel(r = 0.33, w = 0.2) {
  const g = new THREE.Group();
  // tyre: lathe profile with rounded shoulders and a block tread normal
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + (i / 16) * Math.PI; prof.push(new THREE.Vector2(r - 0.045 + Math.cos(a) * 0.045 * (Math.abs(Math.sin(a)) > 0.7 ? 1 : 1.0), (w / 2) * Math.sin(a) * 1.0)); }
  const inner: THREE.Vector2[] = [new THREE.Vector2(r * 0.62, -w / 2 + 0.01), ...prof.map((p) => new THREE.Vector2(Math.max(p.x, r * 0.62), p.y)), new THREE.Vector2(r * 0.62, w / 2 - 0.01)];
  const tg = new THREE.LatheGeometry(inner, 40); tg.rotateX(Math.PI / 2);
  const tread = ctex("wl_tread_n", 64, 256, (c) => { c.fillStyle = "rgb(128,128,255)"; c.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 16) { c.fillStyle = "rgb(128,90,220)"; c.fillRect(4, y, 24, 6); c.fillRect(36, y + 8, 24, 6); } }).clone();
  tread.colorSpace = THREE.NoColorSpace; tread.repeat.set(1, 4); tread.needsUpdate = true;
  add(g, tg, mc("tyre", () => new THREE.MeshStandardMaterial({ color: "#1a1a1b", roughness: 0.88, normalMap: tread, normalScale: new THREE.Vector2(0.8, 0.8) })));
  // galvanised 5-lug rim with a hub cap
  const rim = new THREE.CylinderGeometry(r * 0.63, r * 0.63, w * 0.78, 30, 1, true); rim.rotateX(Math.PI / 2); add(g, rim, galv());
  const disc = new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.012, 30); disc.rotateX(Math.PI / 2); add(g, disc, galv(), 0, 0, w * 0.12);
  add(g, new THREE.CylinderGeometry(0.05, 0.06, 0.06, 18).rotateX(Math.PI / 2), steel(), 0, 0, w * 0.16);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(g, new THREE.CylinderGeometry(0.009, 0.009, 0.03, 6).rotateX(Math.PI / 2), steel(), Math.cos(a) * 0.075, Math.sin(a) * 0.075, w * 0.14); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.014, 12).rotateX(Math.PI / 2), mc("hole", () => new THREE.MeshStandardMaterial({ color: "#0c0c0d", roughness: 0.9 })), Math.cos(a) * 0.15, Math.sin(a) * 0.15, w * 0.125); }
  return g;
}
export function makeTrailer(o: { snow?: number } = {}): THREE.Group {
  const T = new THREE.Group(); T.name = "boatTrailer"; const G = galv();
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // main rails (C-channel look: box tube), tongue A-frame, cross members
  const RY = 0.47;
  for (const s of [-1, 1]) { add(T, rbox(4.6, 0.1, 0.06, 0.005), G, -0.5, RY, s * 0.56);
    add(T, rod(V(1.8, RY, s * 0.56), V(3.3, RY, s * 0.06), 0.045, 0.045, 4), G); }
  add(T, rbox(1.4, 0.1, 0.1, 0.006), G, 3.4, RY, 0);   // tongue tube
  for (const x of [-2.6, -1.6, -0.4, 0.8, 1.8]) add(T, rbox(0.06, 0.08, 1.16, 0.005), G, x, RY, 0);
  // coupler + safety chains + jack
  add(T, rbox(0.36, 0.12, 0.12, 0.03), G, 4.0, RY, 0); add(T, new THREE.SphereGeometry(0.06, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), G, 4.05, RY - 0.02, 0);
  add(T, rod(V(3.95, RY + 0.06, 0), V(4.1, RY + 0.08, 0), 0.012), steel());
  for (const s of [-1, 1]) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(V(3.7 + t * 0.45, RY - 0.05 - Math.sin(Math.PI * t) * 0.18, s * (0.05 + 0.02 * t))); } add(T, tube(pts, 0.008, 24, 4), steel()); }
  add(T, new THREE.CylinderGeometry(0.035, 0.035, 0.55, 12), G, 3.3, RY + 0.05, 0.12); add(T, rod(V(3.3, RY + 0.32, 0.12), V(3.3, RY + 0.32, 0.25), 0.01), steel());
  add(T, new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14).rotateX(Math.PI / 2), rubber(), 3.3, 0.06, 0.12);
  // torsion axle + springs + wheels + fenders with step pads
  add(T, new THREE.CylinderGeometry(0.035, 0.035, 1.9, 10).rotateX(Math.PI / 2), G, -0.4, 0.33, 0);
  for (const s of [-1, 1]) add(T, rbox(1.0, 0.05, 0.06, 0.01), G, -0.4, 0.4, s * 0.56);
  const wheels: THREE.Group[] = [];
  for (const s of [-1, 1]) { const w = wheel(); w.position.set(-0.4, 0.33, s * 0.92); if (s < 0) w.rotation.y = Math.PI; T.add(w); wheels.push(w);
    const fg = new THREE.CylinderGeometry(0.43, 0.43, 0.28, 24, 1, true, -Math.PI / 2 - 0.9, 1.8); fg.rotateX(Math.PI / 2); fg.rotateZ(0); add(T, fg, mc("fender", () => new THREE.MeshStandardMaterial({ color: "#d7dbde", metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide })), -0.4, 0.33, s * 0.92);
    add(T, rbox(0.26, 0.012, 0.22, 0.004), mc("tread", () => new THREE.MeshStandardMaterial({ color: "#2b2b2d", roughness: 0.9 })), -0.4, 0.77, s * 0.92);
    add(T, rod(V(-0.4, RY, s * 0.59), V(-0.4, 0.72, s * 0.8), 0.015), G); }
  // bunks: carpeted boards angled to the hull deadrise; keel rollers
  const carpet = mc("carpet", () => { const t = ctex("wl_carpet", 128, 128, (g, r) => { g.fillStyle = "#3a3d44"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${20 + r() * 60},${20 + r() * 60},${30 + r() * 60},0.5)`; g.fillRect(r() * 128, r() * 128, 1, 2); } }); return new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); });
  const BZ = 0.42, bunkY = BOAT.keel + BZ * Math.tan(dead(0.3)) + 0.02;   // hull bottom height at z = BZ (boat-local), above the keel by deadrise
  const mountY = 0.66 - bunkY + 0.0;   // boat origin height so that the hull bottom rests on bunk tops at y 0.66
  for (const s of [-1, 1]) { const b = add(T, rbox(3.4, 0.05, 0.14, 0.01), carpet, -0.3, 0.635, s * BZ); b.rotation.x = s * -dead(0.3);
    for (const x of [-1.6, -0.4, 0.8]) add(T, rbox(0.05, 0.16, 0.05, 0.005), G, x, 0.55, s * BZ); }
  for (const x of [-1.6, 0.8, 2.0]) { add(T, new THREE.CylinderGeometry(0.05, 0.05, 0.16, 14).rotateX(Math.PI / 2), mc("roller", () => new THREE.MeshStandardMaterial({ color: "#1d2a40", roughness: 0.6 })), x, mountY + BOAT.keel - 0.05, 0);
    add(T, rbox(0.05, mountY + BOAT.keel - 0.1 - RY, 0.18, 0.005), G, x, (mountY + BOAT.keel - 0.1 + RY) / 2, 0); }
  // winch post, bow roller, winch with crank, strap to the bow eye
  const WX = 2.65; add(T, rbox(0.08, 0.75, 0.08, 0.006), G, WX, RY + 0.4, 0); add(T, rod(V(WX, RY, 0), V(WX - 0.5, RY + 0.55, 0), 0.03, 0.03, 4), G);
  const bowEyeY = mountY + 0.25; add(T, new THREE.CylinderGeometry(0.05, 0.05, 0.2, 14).rotateX(Math.PI / 2), mc("roller", () => new THREE.MeshStandardMaterial({ color: "#1d2a40", roughness: 0.6 })), WX - 0.06, bowEyeY + 0.1, 0);
  add(T, new THREE.CylinderGeometry(0.06, 0.06, 0.16, 16).rotateX(Math.PI / 2), G, WX + 0.05, RY + 0.62, 0); add(T, new THREE.CylinderGeometry(0.09, 0.09, 0.01, 20).rotateX(Math.PI / 2), G, WX + 0.05, RY + 0.62, 0.09);
  add(T, rod(V(WX + 0.05, RY + 0.62, 0.11), V(WX + 0.2, RY + 0.75, 0.13), 0.01), steel()); add(T, new THREE.CylinderGeometry(0.014, 0.014, 0.07, 8).rotateX(Math.PI / 2), blackPl(), WX + 0.2, RY + 0.75, 0.16);
  add(T, tube([V(WX + 0.05, RY + 0.66, 0), V(WX - 0.15, bowEyeY + 0.04, 0), V(WX - 0.32, bowEyeY, 0)], 0.012, 8, 4), mc("strap", () => new THREE.MeshStandardMaterial({ color: "#2a62c8", roughness: 0.7 })));
  // light bar with tail lights, side markers, plate
  const red = mc("tailR", () => new THREE.MeshPhysicalMaterial({ color: "#a80c12", roughness: 0.15, clearcoat: 1, emissive: "#ff1010", emissiveIntensity: 0 }));
  add(T, rbox(0.05, 0.05, 1.5, 0.005), G, -2.8, RY + 0.03, 0);
  for (const s of [-1, 1]) { add(T, rbox(0.06, 0.14, 0.22, 0.02), blackPl(), -2.83, RY + 0.12, s * 0.66); add(T, rbox(0.012, 0.11, 0.19, 0.01), red, -2.865, RY + 0.12, s * 0.66);
    add(T, rbox(0.06, 0.04, 0.03, 0.008), mc("amber", () => new THREE.MeshPhysicalMaterial({ color: "#e08a10", roughness: 0.2, clearcoat: 1 })), 1.6, RY + 0.08, s * 0.6); }
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshStandardMaterial({ map: plateTex(), roughness: 0.5, metalness: 0.2 })); plate.position.set(-2.87, RY + 0.12, -0.3); plate.rotation.y = -Math.PI / 2; plate.userData.noInk = true; T.add(plate);
  // wiring harness along the left rail
  add(T, tube([V(4.0, RY - 0.03, -0.06), V(3.0, RY - 0.06, -0.2), V(1.5, RY - 0.06, -0.6), V(-1.5, RY - 0.06, -0.6), V(-2.8, RY - 0.04, -0.62)], 0.006, 30, 4), mc("wire", () => new THREE.MeshStandardMaterial({ color: "#8a5a2a", roughness: 0.7 })));
  // snow on fenders and rails
  const SN = new THREE.Group(); T.add(SN); const smt = snowMat();
  for (const s of [-1, 1]) { const f = add(SN, rbox(0.42, 0.14, 0.3, 0.06), smt, -0.4, 0.78, s * 0.92); f.userData.base = 0.77;
    const r = add(SN, rbox(4.2, 0.1, 0.09, 0.04), smt, -0.6, RY + 0.06, s * 0.56); r.userData.base = RY + 0.05; }
  const tg = add(SN, rbox(1.3, 0.1, 0.12, 0.04), smt, 3.4, RY + 0.06, 0); tg.userData.base = RY + 0.05;
  T.traverse((x) => { x.userData.noInk = true; });
  T.userData.hitch = new THREE.Vector3(4.05, RY - 0.01, 0); T.userData.boatMount = new THREE.Vector3(0.05, mountY, 0);
  const api: TrailerApi = {
    roll: (a) => { for (const w of wheels) w.rotation.z = -a; },
    setSnow: (k) => { SN.visible = k > 0.001; SN.children.forEach((m) => { const h = Math.max(0.01, k); m.scale.y = h; m.position.y = (m.userData.base as number) + 0.05 * h; }); },
    setLights: (on) => { red.emissiveIntensity = on ? 2.2 : 0; },
  };
  T.userData.api = api; api.setSnow(o.snow ?? 0); return T;
}
/** the boat strapped on its trailer, motor tilted up for the road */
export function makeBoatOnTrailer(o: BoatOpts & { snow?: number } = {}) {
  const group = new THREE.Group(), trailer = makeTrailer({ snow: o.snow }), boat = makeBoat({ tilt: 1.05, ...o });
  boat.position.copy(trailer.userData.boatMount as THREE.Vector3); trailer.add(boat); group.add(trailer);
  // transom tie-down straps from the stern eyes to the trailer frame
  for (const s of [-1, 1]) { const a = new THREE.Vector3(-2.75 + 0.05, (trailer.userData.boatMount as THREE.Vector3).y + 0.3, s * 1.05), b = new THREE.Vector3(-2.2, 0.5, s * 0.58);
    add(trailer, tube([a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -0.02, s * 0.03)), b], 0.01, 8, 4), mc("strap", () => new THREE.MeshStandardMaterial({ color: "#2a62c8", roughness: 0.7 }))); }
  return { group, boat, trailer };
}
void rnd;
