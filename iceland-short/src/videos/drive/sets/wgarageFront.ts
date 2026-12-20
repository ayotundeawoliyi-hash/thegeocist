// Ron's garage, outside: the whole building shell + its street front, for sets/winter.ts to call in place of its old
// garage block (sets/winter.ts lines "---- Ron's garage" .. "concrete apron", i.e. the facade WB/B calls, roof, roof snow,
// garageInterior/garageFront, the two half-open panels with their tracks + point lights, the sign, and the apron flat).
//
// buildGarageFront(parent, opts?) builds, at the same place and size as before (gx 9.2, gz -40, GW 19, GH 7.3, GD 14):
//  - brick walls with world-aligned bricks (continuous across piers, header, reveals and window openings), precast
//    lintels, steel corner guards, concrete pier plinths, a brick parapet with precast coping, cornice band, scuppers,
//    downpipes with ice at the shoes, icicles, a flat roof with deep snow, a flue, an exhaust fan and a vent stack;
//  - clerestory windows (frames, sills, glass) on both side walls and a steel personnel door on the bay-2 side;
//  - the RON'S GARAGE / ONLY ONE FOR 80 MILES sign: a metal box cabinet on rails with three gooseneck lamps (real
//    spot lights at night) and snow on its top;
//  - two roll-up shutters that really roll: 77 curved interlocking slats per door run in C-channel guides and wrap,
//    layer by layer, onto a spring drum (the coil radius grows as it opens) under a sheet-steel hood with end brackets;
//    an aluminium bottom bar with rubber seal, lift handles and a pull strap rides the bottom slat;
//  - the shutter line: dry concrete inside; outside a shovelled apron (thin fresh dusting, wet dark tyre tracks and
//    boot prints, plough windrows of dirty snow between and beside the bays, a drift against the wall), trench drains,
//    melt-water puddles at the threshold, scattered road salt, and the warm interior light spilling out under the
//    shutter onto the snow (one shadowed spot light per bay, cut by the curtain);
//  - bollards, bay numbers, wall lamps, an OPEN sign, a stack of old tyres.
//
// API
//   const G = buildGarageFront(parent, { interior: true })
//   G.group, G.interior (see sets/winterGarage.ts: lifts, register drawer, clock, spots)
//   G.setShutter(open, bay?)   0 shut .. 1 fully open; bay 1, 2 or omitted for both
//   G.setLights(mode)          "day" | "blue" | "night" | "off": interior lights, spill, sign lamps, wall lamps
//   G.spots                    interior spots + outside marks: board (sandwich board at the shutter line, with ry),
//                              wheelOut, gloveOut (on the snow just outside the line), stoolLine1/2 (inside the line)
//   G.lift                     = G.interior.lift (car origins on the lifts), G.bays = [bz1, bz2]
//   applyGarageEvening(scene, mode)   dev helper: darkens the photo-sky winter look into blue hour / night
import * as THREE from "three";
import { staticFile } from "remotion";
import { ctex, fit, LAT, rbox } from "../kit";
import { phMat, needTex } from "./winterTown";
import { garageInterior, GarageInterior, Kit, M, glow, phAt, FY } from "./winterGarage";
import { needPH } from "./phProps";

needTex(["red_brick_03", "dirty_concrete", "snow_03", "painted_metal_shutter", "metal_plate"]);
needPH(["industrial_wall_lamp", "exterior_aircon_unit"]);
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
const snowTex = new Map<string, THREE.Texture>();
for (const f of ["snow_02.jpg", "snow_02_n.jpg"]) PRE.push(new THREE.TextureLoader().loadAsync(staticFile("winter/" + f)).then((t) => { snowTex.set(f, t); }).catch(() => undefined));
export const snowMap = (f: string, rep: number, color: boolean) => { const b = snowTex.get(f); const t = b ? b.clone() : new THREE.Texture(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };

export const GAR = { gx: 9.2, gz: -40, GW: 19, GH: 7.3, GD: 14, DH: 4.6, DW: 6.9 };
const SWG = 8.0, SYG = 6.05;
const rnd = (seed: number) => { let s = (Math.abs(Math.round(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, z: number) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x: number, z: number) => vnoise(x, z) * 0.55 + vnoise(x * 2.1 + 5, z * 2.1) * 0.3 + vnoise(x * 4.3, z * 4.3 + 9) * 0.15;
const sstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** box whose UVs are world coordinates (metres): bricks line up across every segment of a wall */
function wbox(w: number, h: number, d: number, cx: number, cy: number, cz: number) {
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, y = p.getY(i) + cy, z = p.getZ(i) + cz, ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    if (ax > 0.5) uv.setXY(i, z * Math.sign(n.getX(i)) * -1, y); else if (ay > 0.5) uv.setXY(i, x, z); else uv.setXY(i, x * Math.sign(n.getZ(i)), y); }
  return g;
}

// ---------------- canvas textures ----------------
const signTex = () => ctex("wgf_sign", 2048, 488, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 488); gr.addColorStop(0, "#c21a22"); gr.addColorStop(1, "#a3121a"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 488);
  g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.strokeRect(26, 26, 1996, 436); g.lineWidth = 4; g.strokeRect(46, 46, 1956, 396);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "rgba(60,0,0,0.45)"; fit(g, "RON'S GARAGE", 1030, 186, 232, 1800, LAT, "900");
  g.fillStyle = "#ffffff"; fit(g, "RON'S GARAGE", 1024, 180, 232, 1800, LAT, "900");
  g.fillStyle = "#ffffff"; g.fillRect(150, 318, 1748, 5);
  g.fillStyle = "#ffd21a"; fit(g, "ONLY ONE FOR 80 MILES", 1024, 382, 92, 1500, LAT, "900");
  const r = rnd(4); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.02 + r() * 0.04})`; g.fillRect(r() * 2048, r() * 488, 2 + r() * 10, 1 + r() * 3); }
  const st = g.createLinearGradient(0, 0, 0, 488); st.addColorStop(0, "rgba(0,0,0,0)"); st.addColorStop(0.85, "rgba(0,0,0,0)"); st.addColorStop(1, "rgba(40,20,10,0.25)"); g.fillStyle = st; g.fillRect(0, 0, 2048, 488);
});
const slatTex = () => ctex("wgf_slat", 1024, 64, (g) => { g.fillStyle = "#9da2a3"; g.fillRect(0, 0, 1024, 64); const r = rnd(8);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < 0.6 ? "70,62,50" : "255,255,250"},${0.03 + r() * 0.07})`; g.fillRect(r() * 1024, r() * 64, 4 + r() * 60, 0.6 + r() * 1.5); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,70,30,${0.08 + r() * 0.15})`; g.beginPath(); g.arc(r() * 1024, r() * 64, 0.8 + r() * 2.2, 0, Math.PI * 2); g.fill(); }
  const sh = g.createLinearGradient(0, 0, 0, 64); sh.addColorStop(0, "rgba(0,0,0,0.18)"); sh.addColorStop(0.25, "rgba(0,0,0,0)"); sh.addColorStop(0.8, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,0.22)"); g.fillStyle = sh; g.fillRect(0, 0, 1024, 64); });
const bayTex = (n: number) => ctex("wgf_bay" + n, 128, 128, (g) => { g.fillStyle = "#f4f1ea"; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#13294b"; g.lineWidth = 8; g.stroke();
  g.fillStyle = "#13294b"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, String(n), 64, 70, 84, 100, LAT, "900"); });
const openTex = () => ctex("wgf_open", 256, 128, (g) => { g.fillStyle = "#16181b"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#ff4a3a"; g.lineWidth = 8; g.strokeRect(10, 10, 236, 108);
  g.fillStyle = "#ff5a48"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "#ff2a1a"; g.shadowBlur = 16; fit(g, "OPEN", 128, 68, 80, 200, LAT, "900"); });
const doorTex = () => ctex("wgf_door", 256, 512, (g) => { g.fillStyle = "#3d5a73"; g.fillRect(0, 0, 256, 512); g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 4; g.strokeRect(24, 30, 208, 200); g.strokeRect(24, 270, 208, 210);
  g.fillStyle = "#f4f1ea"; g.fillRect(60, 120, 136, 40); g.fillStyle = "#13294b"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "OFFICE", 128, 141, 26, 120, LAT, "900");
  const r = rnd(3); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.03 + r() * 0.05})`; g.fillRect(r() * 256, r() * 512, 1 + r() * 6, 1 + r() * 3); } });

const streakTex = () => ctex("wgf_streak", 256, 512, (g) => { g.clearRect(0, 0, 256, 512); const r = rnd(12);
  for (let i = 0; i < 70; i++) { const x = r() * 256, w = 2 + r() * 10, L = 80 + r() * 420, a = 0.05 + r() * 0.16, gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, `rgba(28,22,16,${a})`); gr.addColorStop(1, "rgba(28,22,16,0)"); g.fillStyle = gr; g.fillRect(x, 0, w, L); }
  const top = g.createLinearGradient(0, 0, 0, 60); top.addColorStop(0, "rgba(25,20,15,0.3)"); top.addColorStop(1, "rgba(25,20,15,0)"); g.fillStyle = top; g.fillRect(0, 0, 256, 60); });
const saltTex = () => ctex("wgf_salt", 1024, 160, (g) => { g.clearRect(0, 0, 1024, 160); const r = rnd(19);
  const wet = g.createLinearGradient(0, 160, 0, 40); wet.addColorStop(0, "rgba(22,18,14,0.45)"); wet.addColorStop(1, "rgba(22,18,14,0)"); g.fillStyle = wet; g.fillRect(0, 0, 1024, 160);
  for (let x = 0; x < 1024; x += 3) { const y = 70 + 22 * Math.sin(x * 0.013) + 14 * Math.sin(x * 0.051 + 2) + r() * 6; g.fillStyle = `rgba(236,234,224,${0.25 + r() * 0.3})`; g.fillRect(x, y, 3, 4 + r() * 10); g.fillStyle = `rgba(236,234,224,${0.08 + r() * 0.12})`; g.fillRect(x, y + 10, 3, 30 + r() * 30); }
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(240,240,232,${0.1 + r() * 0.3})`; g.fillRect(r() * 1024, 90 + r() * 70, 1 + r() * 3, 1 + r() * 3); } });
const toneTex = () => ctex("wgf_tone", 512, 512, (g) => { g.clearRect(0, 0, 512, 512); const r = rnd(23);
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, rr = 20 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, rr), c = r() < 0.6 ? "45,25,18" : "230,205,180"; gr.addColorStop(0, `rgba(${c},${0.06 + r() * 0.08})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? "rgba(70,35,25,0.18)" : "rgba(200,170,140,0.14)"; g.fillRect(r() * 512, r() * 512, 10 + r() * 12, 5 + r() * 3); } });
const decalM = (t: THREE.Texture) => { const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData.noInk = true; return m; };

// ---------------- roll-up shutter ----------------
type Shutter = { set: (open: number) => void; open: number; group: THREE.Group };
/** profile of one curved interlocking slat in (x = across the curtain, street side -x; y = up), pitch p */
function slatGeo(W: number, p: number) {
  const s = new THREE.Shape(), out: [number, number][] = [], inn: [number, number][] = [];
  for (let i = 0; i <= 10; i++) { const y = -p / 2 + 0.004 + (p - 0.012) * (i / 10), k = (2 * (y) / p); out.push([-0.004 - 0.0075 * (1 - k * k), y]); inn.push([-0.0015 - 0.0075 * (1 - k * k), y]); }
  s.moveTo(0.002, -p / 2); s.lineTo(-0.003, -p / 2 + 0.002);
  for (const q of out) s.lineTo(q[0], q[1]);
  s.lineTo(-0.003, p / 2 - 0.004); s.lineTo(0.0, p / 2); s.lineTo(0.006, p / 2 - 0.002); s.lineTo(0.006, p / 2 - 0.008); s.lineTo(0.002, p / 2 - 0.009);
  for (const q of inn.slice().reverse()) s.lineTo(q[0], q[1]);
  s.lineTo(0.004, -p / 2 + 0.005); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false, curveSegments: 2 }); g.translate(0, 0, -W / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute, pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getZ(i) + W / 2) / 7, (pos.getY(i) + p / 2) / p);
  g.computeVertexNormals(); return g;
}
function buildShutter(K: Kit, root: THREE.Group, xC: number, bz: number, W: number, yTop: number): Shutter {
  const g = new THREE.Group(); root.add(g);
  const p = 0.076, t = 0.021, R0 = 0.11, xD = xC + 0.17, yG = yTop + 0.12, yD = yG + 0.3, BAR = 0.075, N = 78, Lc = N * p;
  const steel = M("#8d939a", 0.4, 0.8), dark = M("#2f3237", 0.5, 0.6), hoodM = M("#b9bcbc", 0.5, 0.6, 0.7), alu = M("#c9cdd1", 0.3, 0.9, 1.0), rub = M("#121213", 0.9);
  // guides: C-channels on the inner wall face, bell-mouth at the top
  for (const s of [-1, 1]) { const gz = bz + s * (W / 2 - 0.035);
    K.box(0.13, yG - FY, 0.012, steel, xC + 0.0, (yG + FY) / 2, gz + s * 0.04, 0, 0.002); K.box(0.13, yG - FY, 0.012, steel, xC, (yG + FY) / 2, gz - s * 0.045, 0, 0.002);
    K.box(0.012, yG - FY, 0.1, steel, xC + 0.065, (yG + FY) / 2, gz - s * 0.002, 0, 0.002);
    for (let y = FY + 0.4; y < yG; y += 0.9) K.box(0.03, 0.06, 0.05, dark, xC + 0.08, y, gz, 0, 0.002);
    const bm = K.box(0.2, 0.012, 0.1, steel, xC + 0.03, yG + 0.02, gz, 0, 0.002); bm.rotation.z = 0.5;
    // end bracket plates + bearing + axle stub
    K.box(0.02, 0.62, 0.62, steel, xD, yD + 0.05, bz + s * (W / 2 + 0.07), 0, 0.004); K.box(0.6, 0.02, 0.1, steel, xD - 0.1, yD + 0.33, bz + s * (W / 2 + 0.07), 0, 0.002);
    K.cyl(0.05, 0.05, 0.06, dark, xD, yD, bz + s * (W / 2 + 0.04), Math.PI / 2, 0, 18); K.cyl(0.02, 0.02, 0.14, steel, xD, yD, bz + s * (W / 2 + 0.1), Math.PI / 2, 0, 10); }
  // hood: a sheet-steel sector over the top and the room side (open underneath, so the coil shows from inside)
  { const hr = 0.32, a0 = -0.45, a1 = 1.85, seg = 18;
    // CylinderGeometry theta -> after rotation.x = PI/2 the angle in the x-y plane is theta - PI/2
    const m = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr, W + 0.1, seg, 1, true, a0 + Math.PI / 2, a1 - a0), hoodM.clone()); (m.material as THREE.Material).side = THREE.DoubleSide;
    m.rotation.set(Math.PI / 2, 0, 0); m.position.set(xD, yD, bz); m.castShadow = m.receiveShadow = true; K.S.add(m);
    K.box(0.04, 0.012, W + 0.1, hoodM, xD + Math.cos(a1) * hr - 0.02, yD + Math.sin(a1) * hr, bz, 0, 0.002);
    const back = K.box(Math.abs(xD + Math.cos(a1) * hr - (xC - 0.065)) + 0.02, 0.012, W + 0.1, hoodM, (xD + Math.cos(a1) * hr + xC - 0.065) / 2, yD + Math.sin(a1) * hr + 0.005, bz, 0, 0.002); void back;
    K.box(0.01, 0.06, W + 0.1, hoodM, xD + Math.cos(a0) * hr + 0.005, yD + Math.sin(a0) * hr - 0.02, bz, 0, 0.002); }
  // the drum (visible at the core when the curtain is low)
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(R0 - 0.004, R0 - 0.004, W + 0.05, 28), M("#6e737a", 0.45, 0.8)); d.rotation.x = Math.PI / 2; d.position.set(xD, yD, bz); d.castShadow = true; root.add(d); }
  // slats
  const mat = new THREE.MeshStandardMaterial({ map: slatTex(), roughness: 0.42, metalness: 0.35, envMapIntensity: 0.8, color: "#ffffff" }); mat.userData.noInk = true;
  const im = new THREE.InstancedMesh(slatGeo(W, p), mat, N); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.userData.noInk = true; g.add(im);
  const col = new THREE.Color(), r = rnd(Math.round(bz * 13) + 99);
  for (let i = 0; i < N; i++) { const lo = Math.max(0, (i - (N - 9)) / 9); const v = 0.82 + r() * 0.07; col.setRGB(v * (1 - 0.32 * lo), v * (1 - 0.36 * lo), v * (1 - 0.42 * lo)); im.setColorAt(i, col); }
  // bottom bar: aluminium T-section, rubber astragal, two lift handles, a pull strap with a loop
  const bar = new THREE.Group(); g.add(bar);
  { const a = new THREE.Mesh(rbox(0.05, BAR - 0.02, W - 0.02, 0.006), alu); a.position.set(0, BAR / 2 + 0.008, 0); bar.add(a);
    const lip = new THREE.Mesh(rbox(0.09, 0.008, W - 0.02, 0.003), alu); lip.position.set(0, 0.02, 0); bar.add(lip);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, W - 0.04, 10), rub); seal.rotation.x = Math.PI / 2; seal.position.y = 0.01; seal.scale.x = 2.2; bar.add(seal);
    for (const s of [-1, 1]) for (const side of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 16, Math.PI), alu); h.position.set(side * 0.035, 0.035, s * 1.4); h.rotation.set(0, side > 0 ? -Math.PI / 2 : Math.PI / 2, -Math.PI / 2); bar.add(h); }
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.75, 0.035), M("#2a3f73", 0.8)); strap.position.set(0.05, -0.33, 0.6); bar.add(strap);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 18), M("#2a3f73", 0.8)); loop.position.set(0.05, -0.74, 0.6); loop.rotation.y = Math.PI / 2; bar.add(loop);
    const lock = new THREE.Mesh(rbox(0.03, 0.05, 0.05, 0.004), M("#b8962e", 0.3, 0.9)); lock.position.set(0.05, 0.02, -W / 2 + 0.25); bar.add(lock); }
  bar.traverse((o) => { o.castShadow = true; o.receiveShadow = true; o.userData.noInk = true; });
  const strap = bar.children[bar.children.length - 3], loop = bar.children[bar.children.length - 2];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), one = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
  const S: Shutter = { open: -1, group: g, set: (open) => {
    open = Math.max(0, Math.min(1, open)); if (open === S.open) return; S.open = open;
    const yb = FY + open * (yTop + 0.02 - FY), yc = yb + BAR;          // bottom of the bar, bottom end of the curtain
    // coil radius depends on the wrapped length, which depends on the free span: iterate
    let rOut = R0 + 0.06, Ls = 0.3, w = 0, Tx = 0, Ty = 0, thT = Math.PI;
    for (let it = 0; it < 4; it++) {
      const dx = xC - xD, dy = yG - yD, d = Math.hypot(dx, dy), phi = Math.atan2(dy, dx); thT = phi - Math.acos(Math.min(0.999, rOut / d));
      Tx = xD + rOut * Math.cos(thT); Ty = yD + rOut * Math.sin(thT); Ls = Math.hypot(Tx - xC, Ty - yG);
      w = Math.max(0.05, Lc - Ls - Math.max(0, yG - yc));
      const a = t / (4 * Math.PI), Phi = (-R0 + Math.sqrt(R0 * R0 + 4 * a * w)) / (2 * a); rOut = R0 + t * Phi / (2 * Math.PI) + t * 0.5;
    }
    const a = t / (4 * Math.PI), ux = (Tx - xC) / Ls, uy = (Ty - yG) / Ls;
    for (let i = 0; i < N; i++) {
      const qd = (i + 0.5) * p; let x: number, y: number, rho: number;
      if (qd <= w) { const e = w - qd, disc = Math.max(0, rOut * rOut - 4 * a * e), D = (rOut - Math.sqrt(disc)) / (2 * a), rr = rOut - t * D / (2 * Math.PI) - t * 0.5, th = thT - D;
        x = xD + rr * Math.cos(th); y = yD + rr * Math.sin(th); rho = th - Math.PI; }
      else if (qd <= w + Ls) { const s = qd - w; x = Tx - ux * s; y = Ty - uy * s; rho = Math.atan2(-ux, uy); }
      else { x = xC; y = yG - (qd - w - Ls); rho = 0; }
      pv.set(x, y, bz); q.setFromAxisAngle(Z, rho); m4.compose(pv, q, one); im.setMatrixAt(i, m4);
    }
    im.instanceMatrix.needsUpdate = true;
    bar.position.set(xC, yb, bz);
    // the strap hangs straight down from the bar until it would touch the floor, then it folds onto it
    const L = Math.min(0.75, Math.max(0.05, yb - FY - 0.01)); strap.scale.y = L / 0.75; strap.position.y = -L / 2; loop.position.y = -L - 0.04; loop.visible = yb - FY > 0.1;
  } };
  S.set(0.3); return S;
}

// ---------------- snow + slush on the apron ----------------
type Track = { pts: [number, number][]; w: number };
function apronFields(bays: number[], gx: number, gz: number) {
  const tracks: Track[] = [];
  for (const bz of bays) for (const s of [-1, 1]) {
    tracks.push({ pts: [[5.1, bz + s * 0.79], [9.9, bz + s * 0.79]], w: 0.21 });                                // straight in
    tracks.push({ pts: [[9.9, bz + s * 0.79 + 0.12], [8.0, bz + s * 0.79 + 0.05], [6.4, bz + s * 0.79 - 0.6], [5.1, bz + s * 0.79 - 1.7]], w: 0.2 });   // the car that left, turning
  }
  const prints: { x: number; z: number; a: number }[] = [], r = rnd(31);
  const walk = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / 0.36), a = Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i < n; i++) { const k = i / n, side = i % 2 ? 1 : -1; prints.push({ x: x0 + (x1 - x0) * k - Math.sin(a) * side * 0.11 + (r() - 0.5) * 0.04, z: z0 + (z1 - z0) * k + Math.cos(a) * side * 0.11 + (r() - 0.5) * 0.04, a: a + (r() - 0.5) * 0.25 }); } };
  for (const bz of bays) { walk(9.8, bz - 2.3, 5.3, bz - 2.8); walk(5.3, bz + 1.9, 9.8, bz + 2.4); walk(9.7, bz + 0.2, 6.2, bz - 0.4); walk(8.2, bz - 3.0, 9.8, bz - 1.1); }
  const segD = (px: number, pz: number, a: [number, number], b: [number, number]) => { const vx = b[0] - a[0], vz = b[1] - a[1], k = Math.max(0, Math.min(1, ((px - a[0]) * vx + (pz - a[1]) * vz) / (vx * vx + vz * vz))); return Math.hypot(px - a[0] - vx * k, pz - a[1] - vz * k); };
  const track = (x: number, z: number) => { let v = 0; for (const t of tracks) { let d = 9; for (let i = 0; i < t.pts.length - 1; i++) d = Math.min(d, segD(x, z, t.pts[i], t.pts[i + 1])); v = Math.max(v, 1 - sstep(t.w * 0.35, t.w * 0.6, d)); } return v; };
  const foot = (x: number, z: number) => { let v = 0; for (const f of prints) { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx) > 0.2 || Math.abs(dz) > 0.2) continue; const c = Math.cos(f.a), s = Math.sin(f.a), u = dx * c + dz * s, w = -dx * s + dz * c; v = Math.max(v, 1 - sstep(0.8, 1.0, Math.hypot(u / 0.15, w / 0.055))); } return v; };
  const corridor = (z: number) => { let v = 0; for (const bz of bays) v = Math.max(v, 1 - sstep(2.95, 3.45, Math.abs(z - bz))); return v; };
  const doorZ = (z: number) => bays.some((bz) => Math.abs(z - bz) < GAR.DW / 2);
  /** snow depth above the concrete (m) */
  const depth = (x: number, z: number) => {
    const c = corridor(z), n = fbm(x * 1.3, z * 1.3);
    const wallDrift = sstep(8.3, gx - 0.05, x) * (doorZ(z) ? 0 : 1) * (x < gx ? 1 : 0);
    const pile = (0.22 + 0.28 * n + 0.18 * sstep(0.6, 1.0, fbm(x * 0.6 + 3, z * 0.5))) * sstep(5.15, 5.9, x) * (1 - 0.35 * sstep(7.5, 9.0, x)) + 0.25 * wallDrift;
    const dust = 0.009 + 0.006 * vnoise(x * 6, z * 6);
    const cut = Math.max(track(x, z), foot(x, z) * 0.85, sstep(9.05, 9.6, x));
    if (x > gx - 0.01 && !doorZ(z)) return 0;                                    // inside the piers: no snow
    let post = 0; for (const bzz of [gz + 7.55, gz + 1.05, gz - 1.05, gz - 7.55]) { const dd = (x - (gx - 0.35 - 0.12)) ** 2 + ((z - bzz) * 1.3) ** 2; post = Math.max(post, 0.2 * Math.exp(-dd / 0.06)); }
    return Math.max(c * dust * (1 - cut) + (1 - c) * pile * (1 - 0.6 * track(x, z)), post);
  };
  return { depth, track, foot, corridor, doorZ, prints };
}
const apronY = (x: number) => 0.135 - 0.07 * sstep(5.2, 9.2, x) * 1.0;   // the slab falls from the walk (0.135) to the threshold (0.065)

/** Build the garage exterior (and, by default, the interior) at its sets/winter.ts position. */
export function buildGarageFront(parent: THREE.Object3D, o: { interior?: boolean } = {}) {
  const { gx, gz, GW, GH, GD, DH, DW } = GAR;
  const root = new THREE.Group(); root.name = "garage"; parent.add(root);
  const K = new Kit();
  const brick = phMat("red_brick_03", 1.6, { nscale: 1.2 }); brick.map!.repeat.set(1 / 1.6, 1 / 1.6); brick.normalMap!.repeat.set(1 / 1.6, 1 / 1.6);
  const WB = (w: number, h: number, d: number, x: number, y0: number, z: number) => K.add(wbox(w, h, d, x, y0 + h / 2, z), brick, x, y0 + h / 2, z);
  const stone = M("#d9d3c4", 0.75), conc = M("#a9a7a2", 0.9), dark = M("#2b2e33", 0.45, 0.6), galv = M("#9da4aa", 0.4, 0.8), yel = M("#e9b81a", 0.45, 0.2), snowM = new THREE.MeshStandardMaterial({ map: snowMap("snow_02.jpg", 1, true), normalMap: snowMap("snow_02_n.jpg", 1, false), color: "#f4f7fb", roughness: 0.82 });
  snowM.userData.noInk = true;
  const bz1 = gz + 4.3, bz2 = gz - 4.3, PAR = 0.6, XB = gx + GD;
  // ---- front wall: piers, header over the doors, parapet; precast lintels; brick reveals
  for (const [zz, ww] of [[gz + 8.6, 1.8], [gz, 1.6], [gz - 8.6, 1.8]] as [number, number][]) WB(0.6, GH, ww, gx + 0.3, 0, zz);
  WB(0.6, GH - DH - 0.25, GW, gx + 0.3, DH + 0.25, gz);
  for (const bz of [bz1, bz2]) { K.box(0.62, 0.25, DW + 0.4, conc, gx + 0.3, DH + 0.125, bz, 0, 0.01); K.box(0.02, 0.012, DW, dark, gx - 0.005, DH + 0.006, bz, 0, 0); }
  WB(0.4, PAR, GW + 0.4, gx + 0.2, GH, gz);                                                                     // front parapet
  // side + back walls with window and door openings, parapets
  const sideWall = (zc: number, outer: number) => {   // zc = wall centre z, outer = +1 (faces +z) or -1
    const holes = outer > 0 ? [{ x0: 12.4, x1: 13.8, y0: 4.6, y1: 5.7 }, { x0: 15.6, x1: 17.0, y0: 4.6, y1: 5.7 }, { x0: 18.8, x1: 20.2, y0: 4.6, y1: 5.7 }] : [{ x0: 13.7, x1: 14.7, y0: 0, y1: 2.15 }, { x0: 17.8, x1: 19.2, y0: 4.6, y1: 5.7 }];
    const xs = [gx + 0.6, ...holes.flatMap((h) => [h.x0, h.x1]), XB].sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], h = holes.find((hh) => hh.x0 === a && hh.x1 === b);
      if (!h) WB(b - a, GH + PAR, 0.4, (a + b) / 2, 0, zc); else { if (h.y0 > 0) WB(b - a, h.y0, 0.4, (a + b) / 2, 0, zc); WB(b - a, GH + PAR - h.y1, 0.4, (a + b) / 2, h.y1, zc); } }
    WB(0.6, GH + PAR, 0.4, gx + 0.3, 0, zc);
    for (const h of holes) { const cx = (h.x0 + h.x1) / 2, w = h.x1 - h.x0, fz = zc + outer * 0.2;
      if (h.y0 > 0) { // window: stone sill + lintel, dark aluminium frame with a mullion, glass, a snow line on the sill
        K.box(w + 0.16, 0.07, 0.48, stone, cx, h.y0 - 0.035, zc + outer * 0.04, 0, 0.006); K.box(w + 0.1, 0.16, 0.42, conc, cx, h.y1 + 0.08, zc, 0, 0.006);
        for (const xx of [h.x0 + 0.03, h.x1 - 0.03, cx]) K.box(0.05, h.y1 - h.y0, 0.07, dark, xx, (h.y0 + h.y1) / 2, zc, 0, 0.004);
        for (const yy of [h.y0 + 0.03, h.y1 - 0.03]) K.box(w, 0.05, 0.07, dark, cx, yy, zc, 0, 0.004);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h.y1 - h.y0 - 0.05), new THREE.MeshPhysicalMaterial({ color: "#8fa6b8", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32, envMapIntensity: 1.2, side: THREE.DoubleSide }));
        gl.position.set(cx, (h.y0 + h.y1) / 2, zc); gl.userData.noInk = true; root.add(gl);
        const sc = K.add(snowCapGeo(w + 0.12, 0.2, 0.06, h.x0 * 7), snowM, cx, h.y0 + 0.0, fz + outer * 0.06, 0, 0, 0); sc.castShadow = false;
        K.add(new THREE.PlaneGeometry(w + 0.2, 1.1), decalM(streakTex()), cx, h.y0 - 0.62, fz + outer * 0.006, 0, outer > 0 ? 0 : Math.PI, 0, false);
      } else { // steel personnel door: frame, leaf (both faces), lever handles, kick plate, a lamp and a step with snow
        const dm = new THREE.MeshStandardMaterial({ map: doorTex(), roughness: 0.45, metalness: 0.3 }); dm.userData.noInk = true;
        for (const xx of [h.x0 + 0.035, h.x1 - 0.035]) K.box(0.07, h.y1, 0.46, dark, xx, h.y1 / 2, zc, 0, 0.004); K.box(w, 0.07, 0.46, dark, cx, h.y1 - 0.035, zc, 0, 0.004);
        K.box(w - 0.12, h.y1 - 0.09, 0.05, M("#3d5a73", 0.45, 0.3), cx, (h.y1 - 0.09) / 2 + 0.01, zc, 0, 0.004);
        for (const s of [-1, 1]) { K.add(new THREE.PlaneGeometry(w - 0.14, h.y1 - 0.1), dm, cx, (h.y1 - 0.1) / 2 + 0.01, zc + s * 0.027, 0, s > 0 ? 0 : Math.PI, 0, false);
          K.box(0.13, 0.025, 0.05, galv, h.x1 - 0.2, 1.02, zc + s * 0.06, 0, 0.008); K.cyl(0.025, 0.025, 0.04, galv, h.x1 - 0.14, 1.02, zc + s * 0.04, Math.PI / 2, 0, 12);
          K.add(new THREE.PlaneGeometry(w - 0.16, 0.25), phMat("metal_plate", 0.5, { color: "#c8cdd2", rough: 0.4 }), cx, 0.14, zc + s * 0.029, 0, s > 0 ? 0 : Math.PI, 0, false); }
        K.box(w + 0.5, 0.15, 0.5, conc, cx, 0.075, zc + outer * 0.45, 0, 0.01); K.add(snowCapGeo(w + 0.4, 0.42, 0.05, 3), snowM, cx, 0.15, zc + outer * 0.47, 0, 0, 0);
        phAt(root, "industrial_wall_lamp", cx, 2.55, zc + outer * 0.2, { anchor: "back", ry: outer > 0 ? 0 : Math.PI });
      } } };
  sideWall(gz + GW / 2 + 0.0, 1); sideWall(gz - GW / 2 - 0.0, -1);
  WB(0.4, GH + PAR, GW + 0.8, XB + 0.2, 0, gz);
  // roof slab, coping all round, cornice band, scuppers + downpipes, roof snow, rooftop kit
  K.box(GD - 0.2, 0.26, GW, M("#5d6166", 0.85), gx + GD / 2 + 0.1, GH - 0.03, gz, 0, 0.004);
  const cop = (len: number, x: number, z: number, alongZ: boolean) => { const b = K.box(alongZ ? 0.52 : len, 0.09, alongZ ? len : 0.52, stone, x, GH + PAR + 0.045, z, 0, 0.012); void b;
    K.add(snowCapGeo(len, 0.5, 0.07, x + z), snowM, x, GH + PAR + 0.09, z, 0, alongZ ? Math.PI / 2 : 0, 0); };
  cop(GW + 0.9, gx + 0.18, gz, true); cop(GW + 0.9, XB + 0.2, gz, true); cop(GD, gx + GD / 2 + 0.3, gz + GW / 2 + 0.2, false); cop(GD, gx + GD / 2 + 0.3, gz - GW / 2 - 0.2, false);
  K.box(0.1, 0.14, GW + 0.5, stone, gx - 0.04, GH - 0.08, gz, 0, 0.01);                                         // cornice band
  K.box(0.08, 0.08, GW + 0.4, stone, gx - 0.03, DH + 0.42, gz, 0, 0.006);                                       // sill band above the lintels
  for (const s of [-1, 1]) { const z = gz + s * (GW / 2 + 0.05);
    K.box(0.22, 0.26, 0.24, galv, gx + 0.6, GH + 0.25, z + s * 0.12, 0, 0.01);
    K.box(0.09, GH + 0.1, 0.09, galv, gx + 0.6, (GH + 0.1) / 2, z + s * 0.2, 0, 0.012); K.box(0.2, 0.08, 0.12, galv, gx + 0.52, 0.12, z + s * 0.2, 0, 0.01);
    for (let y = 1.2; y < GH; y += 1.8) K.box(0.03, 0.04, 0.16, dark, gx + 0.6, y, z + s * 0.12, 0, 0.003);
    // ice at the shoe: a glossy frozen spill
    const ice = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshPhysicalMaterial({ color: "#cfe3f0", roughness: 0.05, transmission: 0.2, transparent: true, opacity: 0.75, envMapIntensity: 1.4 }));
    ice.rotation.x = -Math.PI / 2; ice.scale.set(1.3, 0.8, 1); ice.position.set(gx + 0.25, 0.138, z + s * 0.25); ice.receiveShadow = true; ice.userData.noInk = true; root.add(ice); }
  { const sw = GD - 0.5, sd = GW - 0.3, n = 60, g = new THREE.PlaneGeometry(sw, sd, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.min(sw / 2 - Math.abs(x), sd / 2 - Math.abs(z)); p.setY(i, 0.32 + 0.08 * fbm(x * 0.5, z * 0.5) + 0.12 * (1 - sstep(0, 0.6, e))); }
    g.computeVertexNormals(); K.add(g, snowM, gx + GD / 2 + 0.1, GH + 0.1, gz, 0, 0, 0); }
  { const fx = XB - 2.85, fz = gz - GW / 2 + 1.1; K.cyl(0.08, 0.08, 1.3, galv, fx, GH + 0.65, fz, 0, 0, 18); K.add(new THREE.ConeGeometry(0.2, 0.14, 18), galv, fx, GH + 1.42, fz); K.cyl(0.012, 0.012, 0.12, galv, fx, GH + 1.32, fz);
    K.add(new THREE.ConeGeometry(0.19, 0.06, 18), snowM, fx, GH + 1.51, fz);
    const ex = gx + 7.5, ez = gz + 3.0; K.box(0.7, 0.4, 0.7, galv, ex, GH + 0.5, ez, 0, 0.02); K.add(new THREE.SphereGeometry(0.48, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), galv, ex, GH + 0.72, ez).scale.y = 0.55; K.add(new THREE.SphereGeometry(0.46, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), snowM, ex, GH + 0.78, ez).scale.y = 0.3;
    K.cyl(0.05, 0.05, 0.8, dark, gx + 11.5, GH + 0.5, gz - 2.2, 0, 0, 12); K.add(new THREE.SphereGeometry(0.06, 10, 6), snowM, gx + 11.5, GH + 0.9, gz - 2.2);
    phAt(root, "exterior_aircon_unit", gx + 10.2, GH + 0.42, gz + 6.0, { keep: ["exterior_aircon_unit"], ry: Math.PI / 2 }); }
  // icicles under the front coping and the sign
  { const r = rnd(77), ice = new THREE.MeshPhysicalMaterial({ color: "#e4f1fa", roughness: 0.08, transmission: 0.3, transparent: true, opacity: 0.85, envMapIntensity: 1.5 }); ice.userData.noInk = true;
    for (let z = gz - GW / 2; z < gz + GW / 2; z += 0.09 + r() * 0.25) { if (r() < 0.35) continue; const L = 0.04 + r() * r() * 0.4; K.add(new THREE.ConeGeometry(0.012 + L * 0.06, L, 6), ice, gx - 0.07, GH + PAR - L / 2, z, Math.PI, 0, 0, false); } }
  // corner guards, pier plinths, bay numbers, wall lamps, OPEN sign
  for (const zz of [gz + 8.6, gz, gz - 8.6]) K.box(0.7, 0.5, zz === gz ? 1.7 : 1.9, conc, gx + 0.3, 0.25, zz, 0, 0.02);
  for (const bz of [bz1, bz2]) for (const s of [-1, 1]) { const z = bz + s * (DW / 2); K.box(0.12, 1.3, 0.012, yel, gx - 0.0, 0.65 + 0.5, z + s * 0.006, 0, 0.002); K.box(0.012, 1.3, 0.12, yel, gx + 0.06, 1.15, z + s * 0.06, 0, 0.002); }
  [bz1, bz2].forEach((bz, i) => { const m = new THREE.MeshStandardMaterial({ map: bayTex(i + 1), roughness: 0.5 }); m.userData.noInk = true; K.add(new THREE.CircleGeometry(0.24, 28), m, gx - 0.012, 3.3, bz + (bz > gz ? 4.3 : -4.3), 0, -Math.PI / 2, 0, false); });
  const wallLamps: THREE.Object3D[] = [];
  for (const z of [gz + 8.6, gz, gz - 8.6]) wallLamps.push(phAt(root, "industrial_wall_lamp", gx - 0.002, 4.15, z, { anchor: "back", ry: -Math.PI / 2 }));
  const openM = new THREE.MeshStandardMaterial({ map: openTex(), emissiveMap: openTex(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 1.2, roughness: 0.3 }); openM.userData.noInk = true;
  K.add(new THREE.PlaneGeometry(0.62, 0.31), openM, gx - 0.012, 2.25, gz, 0, -Math.PI / 2, 0, false); K.box(0.02, 0.35, 0.66, dark, gx - 0.0, 2.25, gz, 0, 0.004);
  // bollards with reflective bands and snow caps
  for (const z of [gz + 7.55, gz + 1.05, gz - 1.05, gz - 7.55]) { K.cyl(0.1, 0.1, 1.05, yel, gx - 0.35, 0.135 + 0.525, z, 0, 0, 20); K.add(new THREE.SphereGeometry(0.1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), yel, gx - 0.35, 1.185, z);
    for (const y of [0.75, 0.95]) K.cyl(0.102, 0.102, 0.06, M("#e9e9e6", 0.25, 0.3), gx - 0.35, y, z, 0, 0, 20); K.add(new THREE.SphereGeometry(0.095, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), snowM, gx - 0.35, 1.2, z).scale.y = 0.6; }

  // ---- weathering: varied brick tone, grime streaks under ledges, salt + wet tide lines at the base
  { const tone = decalM(toneTex()), streak = decalM(streakTex()), salt = decalM(saltTex()); tone.map!.repeat.set(3, 1); salt.map!.repeat.set(4, 1);
    const front = (w: number, h: number, m: THREE.Material, y: number, z: number, off = 0.004) => K.add(new THREE.PlaneGeometry(w, h), m, gx - off, y, z, 0, -Math.PI / 2, 0, false);
    front(GW, GH + PAR - DH - 0.25, tone, (DH + 0.25 + GH + PAR) / 2, gz);
    for (const [zz, ww] of [[gz + 8.6, 1.8], [gz, 1.6], [gz - 8.6, 1.8]] as [number, number][]) { front(ww, DH - 0.5, tone, 0.5 + (DH - 0.5) / 2, zz); front(ww, 0.75, salt, 0.5 + 0.375, zz, 0.006); K.add(new THREE.PlaneGeometry(ww === 1.6 ? 1.7 : 1.9, 0.5), salt, gx - 0.056, 0.25, zz, 0, -Math.PI / 2, 0, false);
      front(ww, 1.6, streak, DH - 0.8, zz, 0.007); }
    front(GW, 1.3, streak, GH + PAR - 0.75, gz, 0.008); front(SWG + 0.3, 0.9, streak, SYG - 1.4, gz, 0.009);
    for (const s of [-1, 1]) { const zf = gz + s * (GW / 2 + 0.2 + 0.004), ry = s > 0 ? 0 : Math.PI;
      K.add(new THREE.PlaneGeometry(GD, GH + PAR), tone, gx + GD / 2 + 0.3, (GH + PAR) / 2, zf, 0, ry, 0, false);
      K.add(new THREE.PlaneGeometry(GD, 0.8), salt, gx + GD / 2 + 0.3, 0.4, zf + s * 0.002, 0, ry, 0, false);
      K.add(new THREE.PlaneGeometry(GD, 1.2), streak, gx + GD / 2 + 0.3, GH + PAR - 0.7, zf + s * 0.003, 0, ry, 0, false); } }
  // ---- the sign: box cabinet on rails, printed face, gooseneck lamps, snow on top
  const SW = SWG, SH = 1.9, SY = SYG;
  { K.box(0.14, SH + 0.1, SW + 0.1, M("#d9dce0", 0.32, 0.8), gx - 0.08, SY, gz, 0, 0.03);
    for (const ry of [SY - 0.6, SY + 0.6]) K.box(0.06, 0.06, SW - 0.6, dark, gx - 0.0, ry, gz, 0, 0.006);
    const face = new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.42, envMapIntensity: 0.45 }); face.userData.noInk = true;
    K.add(new THREE.PlaneGeometry(SW - 0.02, SH - 0.02), face, gx - 0.152, SY, gz, 0, -Math.PI / 2, 0, false);
    K.add(snowCapGeo(SW + 0.05, 0.16, 0.06, 5), snowM, gx - 0.08, SY + SH / 2 + 0.05, gz, 0, Math.PI / 2, 0); }
  const goose: THREE.SpotLight[] = [], bulbM = glow("#fff1d0", 0.2);
  for (const z of [gz - 2.7, gz, gz + 2.7]) {
    K.box(0.04, 0.16, 0.12, dark, gx - 0.02, GH + 0.2, z, 0, 0.006);
    K.tube([new THREE.Vector3(gx - 0.03, GH + 0.2, z), new THREE.Vector3(gx - 0.35, GH + 0.42, z), new THREE.Vector3(gx - 0.75, GH + 0.3, z), new THREE.Vector3(gx - 0.86, GH + 0.05, z)], 0.016, M("#1e3a2c", 0.4, 0.5), 32, 8);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 24, 1, true), M("#1e3a2c", 0.4, 0.5)); shade.material.side = THREE.DoubleSide; shade.position.set(gx - 0.86, GH - 0.02, z); shade.rotation.z = -0.55; shade.castShadow = true; root.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), bulbM); bulb.position.set(gx - 0.84, GH - 0.07, z); root.add(bulb);
    root.add(new THREE.Mesh(snowCapGeo(0.34, 0.2, 0.05, z), snowM).translateX(gx - 0.86).translateY(GH + 0.07).translateZ(z));
    const sp = new THREE.SpotLight("#ffe2b0", 0, 7, 0.9, 0.6, 1.4); sp.position.set(gx - 0.82, GH - 0.1, z); sp.target.position.set(gx - 0.1, SY - 0.2, z); root.add(sp, sp.target); goose.push(sp); }

  // ---- the shutters, the shutter line (thresholds, drains), the spill lights
  const xC = gx + 0.6 + 0.065;
  const shutters = [buildShutter(K, root, xC, bz1, DW + 0.08, DH), buildShutter(K, root, xC, bz2, DW + 0.08, DH)];
  const spill: THREE.SpotLight[] = [];
  for (const bz of [bz1, bz2]) {
    // trench drain in the reveal: dark slot + steel grate, an aluminium threshold where the seal lands
    K.box(0.16, 0.01, DW, M("#0c0c0d", 0.9), gx + 0.32, 0.061, bz, 0, 0); for (let z = bz - DW / 2 + 0.03; z < bz + DW / 2; z += 0.05) K.box(0.15, 0.012, 0.012, galv, gx + 0.32, 0.068, z, 0, 0);
    K.box(0.012, 0.014, DW, galv, gx + 0.24, 0.068, bz, 0, 0); K.box(0.012, 0.014, DW, galv, gx + 0.4, 0.068, bz, 0, 0);
    K.box(0.06, 0.008, DW, M("#b9bec4", 0.35, 0.85), xC, FY + 0.004, bz, 0, 0.002);
    const sp = new THREE.SpotLight("#ffd9a8", 0, 17, 0.72, 0.75, 1.3); sp.position.set(gx + 4.4, 3.3, bz); sp.target.position.set(gx - 3.2, 0, bz);
    sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0006; sp.shadow.normalBias = 0.02; sp.shadow.camera.near = 0.3; sp.shadow.camera.far = 18; root.add(sp, sp.target); spill.push(sp);
  }

  // ---- the apron: concrete slab, snow layer, salt
  const fields = apronFields([bz1, bz2], gx, gz);
  const AX0 = 5.18, AX1 = xC - 0.01, AZ0 = gz - GW / 2 - 0.3, AZ1 = gz + GW / 2 + 0.3;
  { // concrete: vertex-coloured wet darkening (tracks, prints, threshold melt) + a roughness map (wet = glossy, puddles = mirror)
    const nx = 94, nz = 390, w = AX1 - AX0, d = AZ1 - AZ0, g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute, cols: number[] = [], uv1: number[] = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (AX0 + AX1) / 2, z = p.getZ(i) + (AZ0 + AZ1) / 2; p.setY(i, apronY(Math.min(x, gx))); uv1.push((x - AX0) / w, (z - AZ0) / d); uv.setXY(i, x / 2.5, z / 2.5);
      const wet = Math.max(fields.corridor(z) * 0.75, sstep(8.9, 9.5, x)), v = 1 - 0.45 * wet - 0.08 * fbm(x * 2, z * 2); cols.push(v, v * 0.985, v * 0.97); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setAttribute("uv1", new THREE.Float32BufferAttribute(uv1, 2)); g.computeVertexNormals();
    const rough = ctex("wgf_aprough", 256, 1024, (c) => { const W = 256, H = 1024; c.fillStyle = "#8a8a8a"; c.fillRect(0, 0, W, H);   // u = x across, v = z along
      for (const bz of [bz1, bz2]) { const v0 = (bz - 3.2 - AZ0) / d, v1 = (bz + 3.2 - AZ0) / d; c.fillStyle = "#4a4a4a"; c.fillRect(0, (1 - v1) * H, W, (v1 - v0) * H);
        const r = rnd(Math.round(bz * 7)); for (let k = 0; k < 9; k++) { const u = 0.72 + r() * 0.26, vv = v0 + r() * (v1 - v0), rr = 8 + r() * 26; const gr = c.createRadialGradient(u * W, (1 - vv) * H, 1, u * W, (1 - vv) * H, rr); gr.addColorStop(0, "#0a0a0a"); gr.addColorStop(0.7, "#141414"); gr.addColorStop(1, "rgba(74,74,74,0)"); c.fillStyle = gr; c.beginPath(); c.ellipse(u * W, (1 - vv) * H, rr * 1.4, rr, 0, 0, Math.PI * 2); c.fill(); } } });
    rough.colorSpace = THREE.NoColorSpace; rough.channel = 1; rough.wrapS = rough.wrapT = THREE.ClampToEdgeWrapping; rough.flipY = true;
    const cm = phMat("dirty_concrete", 2.5, { color: "#b4b2ac", rough: 1.0, env: 0.9 }); cm.map!.repeat.set(1, 1); cm.normalMap!.repeat.set(1, 1); cm.vertexColors = true; cm.roughnessMap = rough; cm.roughness = 1;
    const m = new THREE.Mesh(g, cm); m.position.set((AX0 + AX1) / 2, 0, (AZ0 + AZ1) / 2); m.receiveShadow = true; m.userData.noInk = true; root.add(m); }
  { // snow: a displaced sheet over the slab; vertex colour = clean white -> grey slush (tracks, pile bottoms, street end)
    const nx = 120, nz = 500, w = AX1 - AX0, d = AZ1 - AZ0, g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute, cols: number[] = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (AX0 + AX1) / 2, z = p.getZ(i) + (AZ0 + AZ1) / 2, dep = fields.depth(x, z), y0 = apronY(Math.min(x, gx));
      p.setY(i, dep > 0.0045 ? y0 + dep : y0 - 0.012); uv.setXY(i, x / 1.6, z / 1.6);
      const tr = fields.track(x, z), dirt = Math.min(1, 0.55 * tr + 0.5 * (1 - sstep(5.2, 6.6, x)) * (1 - fields.corridor(z)) + 0.35 * (1 - sstep(0.0, 0.12, dep)) * (1 - fields.corridor(z)) + 0.15 * fbm(x * 3, z * 3));
      cols.push(1 - 0.42 * dirt, 1 - 0.44 * dirt, 1 - 0.47 * dirt); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    const sm = new THREE.MeshStandardMaterial({ map: snowMap("snow_02.jpg", 1, true), normalMap: snowMap("snow_02_n.jpg", 1, false), vertexColors: true, roughness: 0.78, color: "#f6f8fb", envMapIntensity: 0.7 }); sm.userData.noInk = true;
    const m = new THREE.Mesh(g, sm); m.position.set((AX0 + AX1) / 2, 0, (AZ0 + AZ1) / 2); m.receiveShadow = true; m.castShadow = true; m.userData.noInk = true; root.add(m);
    // slush clumps knocked off wheel arches + scattered road salt in the cleared lanes
    const r = rnd(5), clump = new THREE.IcosahedronGeometry(1, 1), cm2 = new THREE.MeshStandardMaterial({ map: phMat("snow_03", 0.4).map, color: "#d8d6d2", roughness: 0.7 }); cm2.userData.noInk = true;
    const cl: THREE.Matrix4[] = []; for (const bz of [bz1, bz2]) for (let k = 0; k < 22; k++) { const x = 6.0 + r() * 3.6, z = bz + (r() < 0.5 ? -1 : 1) * (0.79 + (r() - 0.5) * 0.4) + (r() - 0.5) * 0.6, s = 0.03 + r() * 0.05;
      cl.push(new THREE.Matrix4().compose(new THREE.Vector3(x, apronY(x) + s * 0.4, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), new THREE.Vector3(s * 1.3, s * 0.6, s))); }
    const ci = new THREE.InstancedMesh(clump, cm2, cl.length); cl.forEach((mm, i) => ci.setMatrixAt(i, mm)); ci.castShadow = ci.receiveShadow = true; ci.userData.noInk = true; root.add(ci);
    const salt: THREE.Matrix4[] = []; for (const bz of [bz1, bz2]) for (let k = 0; k < 1400; k++) { const x = 5.3 + r() * 4.4, z = bz + (r() - 0.5) * 6.2, s = 0.0025 + r() * 0.004;
      salt.push(new THREE.Matrix4().compose(new THREE.Vector3(x, apronY(Math.min(x, gx)) + s * 0.5, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), new THREE.Vector3(s, s, s))); }
    const sMat = new THREE.MeshStandardMaterial({ color: "#f1efe9", roughness: 0.35, envMapIntensity: 1.2 }); sMat.userData.noInk = true;
    const si = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), sMat, salt.length); salt.forEach((mm, i) => si.setMatrixAt(i, mm)); si.receiveShadow = true; si.userData.noInk = true; root.add(si);
  }

  // ---- interior
  let interior: GarageInterior | null = null;
  if (o.interior !== false) { interior = garageInterior(gx, gz, GW, GH, GD); root.add(interior.group); }
  const merged = K.merged(); root.add(merged);
  root.traverse((c) => { c.userData.noInk = true; });

  const api = {
    group: root, interior, bays: [bz1, bz2] as [number, number], shutters,
    /** snow surface height on the apron (null off it) */
    snowY: (x: number, z: number): number | null => { if (x < AX0 || x > xC || z < AZ0 || z > AZ1) return null; const dep = fields.depth(x, z), y0 = apronY(Math.min(x, gx)); return dep > 0.0045 ? y0 + dep : y0 - 0.012; },
    get lift() { return interior ? interior.lift : []; },
    setShutter: (open: number, bay?: 1 | 2) => { shutters.forEach((s, i) => { if (!bay || bay === i + 1) s.set(open); }); },
    setLights: (mode: "day" | "blue" | "night" | "off") => {
      const L = mode === "off" ? 0 : mode === "day" ? 0.75 : 1, eve = mode === "blue" || mode === "night";
      interior?.setLights(L); for (const s of spill) s.intensity = mode === "off" ? 0 : mode === "day" ? 6 : mode === "blue" ? 15 : 18;
      for (const s of goose) s.intensity = eve ? (mode === "night" ? 26 : 20) : 0; bulbM.emissiveIntensity = eve ? 4 : 0.2;
      for (const w of wallLamps) w.traverse((c) => { const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && (c as THREE.Mesh).isMesh && /glass|bulb|lamp/i.test(m.name + c.name)) { if (!m.userData.cl) { (c as THREE.Mesh).material = m.clone(); ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).userData.cl = true; }
        const mm = (c as THREE.Mesh).material as THREE.MeshStandardMaterial; mm.emissive = new THREE.Color("#ffe2b0"); mm.emissiveIntensity = eve ? 1.6 : 0; } });
      openM.emissiveIntensity = mode === "off" ? 0.05 : eve ? 2.2 : 1.1;
    },
    spots: { ...(interior?.spots ?? {}),
      board: { pos: new THREE.Vector3(gx + 0.25, apronY(gx), bz2 - 3.0), ry: -Math.PI / 2 }, wheelOut: new THREE.Vector3(gx - 0.8, apronY(gx - 0.8), bz2 + 0.1),
      gloveOut: new THREE.Vector3(gx + 0.25, apronY(gx), bz2 - 1.2), stoolLine1: new THREE.Vector3(xC + 0.65, FY, bz2 - 0.8), stoolLine2: new THREE.Vector3(xC + 0.65, FY, bz2 + 0.4) },
  };
  api.setLights("day");
  return api;
}
export type GarageFront = ReturnType<typeof buildGarageFront>;

/** a lumpy snow cap lying along x (length L, width W, height H), base at y = 0 */
export function snowCapGeo(L: number, W: number, H: number, seed: number) {
  const nx = Math.max(6, Math.ceil(L * 8)), nz = 8, g = new THREE.PlaneGeometry(L, W, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), u = (2 * z) / W, prof = Math.max(0, 1 - u * u) ** 0.6, endF = sstep(0, 0.12, L / 2 - Math.abs(x));
    p.setY(i, H * prof * endF * (0.75 + 0.5 * vnoise(x * 4 + seed, z * 9 + seed))); p.setZ(i, z * (1 + 0.06 * Math.sin(x * 7 + seed))); }
  g.computeVertexNormals(); return g;
}

/** Dev helper: turn the winter photo-sky look (applyWinterLook) into blue hour or night. Call after applyWinterLook. */
export function applyGarageEvening(scene: THREE.Scene, mode: "blue" | "night") {
  const night = mode === "night";
  scene.traverse((o) => { const h = o as THREE.HemisphereLight, d = o as THREE.DirectionalLight, m = o as THREE.Mesh;
    if (h.isHemisphereLight) { h.color.set(night ? "#2a3c6e" : "#4d66b0"); h.groundColor.set(night ? "#141826" : "#2a3350"); h.intensity = night ? 0.12 : 0.16; }
    if (d.isDirectionalLight) { d.color.set(night ? "#8fa6ff" : "#9fb2ff"); d.intensity = night ? 0.18 : 0.24; }
    if (m.isMesh && m.renderOrder === -20 && (m.material as THREE.MeshBasicMaterial).map) (m.material as THREE.MeshBasicMaterial).color.set(night ? "#1b2647" : "#3a5096"); });
  (scene as unknown as { environmentIntensity: number }).environmentIntensity = night ? 0.05 : 0.12;
  scene.fog = new THREE.Fog(night ? "#121a33" : "#3b4c80", 30, 300);
}
/** undo applyGarageEvening's sky tint (for harnesses that switch looks between shots) */
export function resetGarageSky(scene: THREE.Scene) { scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.renderOrder === -20 && (m.material as THREE.MeshBasicMaterial).map) (m.material as THREE.MeshBasicMaterial).color.set("#ffffff"); }); }
