// wdetail: the quiet exterior details of the winter short (all subtle, all deterministic in t):
//   footprints   boot prints in the snow (older ones filled-in and faint; fresh ones behind walking characters) + wheel tracks
//   parkedCars   uncleared parked cars: snow on the roof, frost (wfx frostTexture) on every window
//   chimneys     soft smoke from chimney pots
//   shoveller    a far-background neighbour scraping / shovelling the walk (cast-kit extra: stan)
//   gutterIce    icicles hanging off the cornices of Main Street with a drip that sparkles now and then
import * as THREE from "three";
import { makeRealCar, poseRealCar } from "../realcars";
import { createActor, Actor } from "./wactor";
import * as F from "./wfx";

type V3 = [number, number, number];
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hash = F.wfxUtil.hash, sst = F.wfxUtil.sst;
const cnv = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

// ------------------------------------------------------------------------------------------------ footprints + tracks
let _print: THREE.CanvasTexture | null = null;
/** a boot sole pressed into snow, toe at the top (+v): dark core, lit rim on one side, tread bars; alpha carries the shape */
function printTex() {
  if (_print) return _print; const c = cnv(128, 256), g = c.getContext("2d")!;
  const sole = (x: number, y: number, w: number, h: number) => { g.beginPath(); g.ellipse(x, y, w, h, 0, 0, Math.PI * 2); };
  g.clearRect(0, 0, 128, 256);
  // soft halo of compressed snow, then the dent
  g.fillStyle = "rgba(120,140,175,0.30)"; sole(64, 92, 54, 84); g.fill(); sole(64, 206, 44, 40); g.fill();
  g.fillStyle = "rgba(70,92,135,0.80)"; sole(64, 92, 44, 74); g.fill(); sole(64, 206, 36, 32); g.fill();
  g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(235,242,255,0.5)"; sole(50, 84, 38, 70); g.fill();   // the lit wall of the dent (sun side)
  g.fillStyle = "rgba(40,58,96,0.55)"; for (let y = 36; y < 160; y += 17) g.fillRect(34, y, 60, 6);                  // tread bars (forefoot)
  for (let y = 186; y < 232; y += 14) g.fillRect(40, y, 48, 5);                                                      // heel
  g.globalCompositeOperation = "source-over";
  _print = new THREE.CanvasTexture(c); _print.colorSpace = THREE.SRGBColorSpace; _print.anisotropy = 8; return _print;
}
let _track: THREE.CanvasTexture | null = null;
/** one tyre track tile (u across, v along): two soft rim ridges and chevron tread */
function trackTex() {
  if (_track) return _track; const c = cnv(64, 128), g = c.getContext("2d")!; g.clearRect(0, 0, 64, 128);
  g.fillStyle = "rgba(95,112,145,0.55)"; g.fillRect(6, 0, 52, 128);
  g.fillStyle = "rgba(55,72,110,0.7)"; for (let y = 0; y < 128; y += 16) { g.beginPath(); g.moveTo(8, y + 12); g.lineTo(32, y + 2); g.lineTo(56, y + 12); g.lineTo(56, y + 16); g.lineTo(32, y + 6); g.lineTo(8, y + 16); g.fill(); }
  g.fillStyle = "rgba(225,235,250,0.55)"; g.fillRect(4, 0, 3, 128); g.fillRect(57, 0, 3, 128);
  const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.1, "rgba(0,0,0,0)"); gr.addColorStop(0.9, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
  _track = new THREE.CanvasTexture(c); _track.colorSpace = THREE.SRGBColorSpace; _track.wrapS = _track.wrapT = THREE.RepeatWrapping; _track.anisotropy = 8; return _track;
}
const decalMat = (map: THREE.Texture, color: string, opacity: number) => { const m = new THREE.MeshStandardMaterial({ map, color, transparent: true, opacity, depthWrite: false, roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); m.userData.noInk = true; return m; };

/** ground height where prints may be laid (null = not snow: the ploughed road) */
export type GroundFn = (x: number, z: number) => number | null;

export class Footprints {
  obj = new THREE.Group(); private old: THREE.InstancedMesh; private fresh: THREE.InstancedMesh; private nFresh: number;
  constructor(private ground: GroundFn, o: { old?: number; fresh?: number } = {}) {
    const geo = new THREE.PlaneGeometry(0.11, 0.3).rotateX(-Math.PI / 2); geo.translate(0, 0, -0.04);
    this.old = new THREE.InstancedMesh(geo, decalMat(printTex(), "#a9b9d6", 0.5), o.old ?? 260); this.nFresh = o.fresh ?? 140;
    this.fresh = new THREE.InstancedMesh(geo, decalMat(printTex(), "#8fa4cb", 0.88), this.nFresh);
    for (const m of [this.old, this.fresh]) { m.frustumCulled = false; m.userData.noInk = true; m.receiveShadow = true; m.renderOrder = 4; this.obj.add(m); }
    this.old.count = 0; this.fresh.count = 0;
  }
  private put(im: THREE.InstancedMesh, i: number, x: number, z: number, yaw: number, s: number): boolean {
    const y = this.ground(x, z); if (y == null) return false;
    const m = new THREE.Matrix4().compose(v3(x, y + 0.004, z), new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), yaw), v3(s, 1, s * 1.05)); im.setMatrixAt(i, m); return true;
  }
  /** walk from a to b (x,z) laying alternating left / right prints every `step` m; seeds the jitter */
  private trail(im: THREE.InstancedMesh, from: number, a: [number, number], b: [number, number], seed: number, step = 0.62, sc = 1): number {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.floor(L / step), yaw = Math.atan2(-dx, -dz) + 0, nx = -dz / L, nz = dx / L; let k = from;
    for (let i = 0; i <= n && k < im.instanceMatrix.count; i++) { const side = i % 2 ? 1 : -1, j = hash(i, seed, 3) - 0.5, u = i * step, x = a[0] + (dx / L) * u + nx * side * 0.1 + nz * 0 + j * 0.05, z = a[1] + (dz / L) * u + nz * side * 0.1 + j * 0.05;
      if (this.put(im, k, x, z, yaw + (hash(i, seed, 9) - 0.5) * 0.18 + side * 0.07, sc * (0.95 + 0.1 * hash(i, seed, 5)))) k++; }
    return k;
  }
  /** the old, faint prints: polyline trails (wandering a little) and short criss-crossing ones */
  setOld(paths: [number, number][][]) { let k = 0; paths.forEach((p, pi) => { for (let i = 0; i + 1 < p.length; i++) k = this.trail(this.old, k, p[i], p[i + 1], pi * 17 + i, 0.66, 1.05); }); this.old.count = k; this.old.instanceMatrix.needsUpdate = true; }
  /** fresh prints: for each walker a trail ending at its feet (called every frame; cheap) */
  setFresh(trails: { from: [number, number]; to: [number, number] }[]) { let k = 0; trails.forEach((tr, i) => { k = this.trail(this.fresh, k, tr.from, tr.to, 100 + i * 7, 0.6, 1); }); this.fresh.count = k; this.fresh.instanceMatrix.needsUpdate = true; }
}

/** a ribbon of tyre track following a polyline (x,z); y from `ground` */
export function tyreTrack(path: [number, number][], ground: GroundFn, width = 0.2, opacity = 0.6): THREE.Mesh | null {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; let d = 0, prev: [number, number] | null = null, n = 0;
  for (let i = 0; i < path.length; i++) { const p = path[i], q = path[Math.min(path.length - 1, i + 1)], r0 = path[Math.max(0, i - 1)]; const tx = q[0] - r0[0], tz = q[1] - r0[1], L = Math.hypot(tx, tz) || 1, nx = -tz / L, nz = tx / L;
    if (prev) d += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; const y = ground(p[0], p[1]); if (y == null) continue;
    pos.push(p[0] + nx * width / 2, y + 0.005, p[1] + nz * width / 2, p[0] - nx * width / 2, y + 0.005, p[1] - nz * width / 2); uv.push(0, d / 0.9, 1, d / 0.9);
    if (n > 0) { const a = (n - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n++; }
  if (n < 2) return null; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, decalMat(trackTex(), "#aebbd4", opacity)); m.frustumCulled = false; m.renderOrder = 3; m.userData.noInk = true; m.receiveShadow = true; return m;
}

// ------------------------------------------------------------------------------------------------ parked, uncleared cars
/** snow on the roof (the car's own snow layer) and frost on every window (wfx frostTexture), engine cold: no driver, no light */
export function parkedCar(kind: "teslamodel3" | "mercedesbenzsprinter", color: string, snow: THREE.Material): THREE.Group {
  const car = makeRealCar(kind, { color, driver: false, snow }); car.userData.driver = false; poseRealCar(car, 0, 0);
  car.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.renderOrder === 3) m.material = F.frostGlassMat(m); });
  return car;
}

// ------------------------------------------------------------------------------------------------ chimney smoke
export class ChimneySmoke {
  obj = new THREE.Group(); private v: F.Vapour[] = [];
  constructor(tops: THREE.Vector3[], wind: V3 = [0.32, 0, 0.08]) {
    tops.forEach((p, i) => { const s = F.steam(p.clone(), { count: 30, life: 6.5, speed: 0.55, spread: 0.12, drag: 0.5, rise: 0.22, wind, size: [0.14, 1.25], alpha: 0.3, swirl: 0.12, grow: 0.6, color: "#eef1f5", shade: "#a2acb9", seed: 3 + i * 5, fadeIn: 0.25,
      env: (tE) => 0.65 + 0.35 * Math.sin(tE * 0.7 + i * 1.9) }); this.v.push(s); this.obj.add(s.obj); });
  }
  update(t: number, cam: THREE.Camera) { for (const v of this.v) v.update(t, cam); }
  setLight(lit: THREE.ColorRepresentation, shade: THREE.ColorRepresentation) { for (const v of this.v) v.setLight(lit, shade, 0.9); }
}

// ------------------------------------------------------------------------------------------------ the neighbour with the shovel
const std = (p: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial(p); m.userData.noInk = true; return m; };
/** a snow shovel: ash shaft along +y with a D-handle at the top, a blue plastic scoop at y = 0 (blade edge at the origin, scoop toward +z). userData.grip hi / lo = hand anchors */
export function snowShovel(): THREE.Group {
  const g = new THREE.Group(), shaft = std({ color: "#b58a55", roughness: 0.6 }), blue = std({ color: "#1f6fd0", roughness: 0.35 }), steel = std({ color: "#bfc5cc", metalness: 1, roughness: 0.3 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.noInk = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(0.017, 0.019, 1.25, 10), shaft, 0, 0.72, 0.1).rotation.x = -0.14;
  const hd = add(new THREE.TorusGeometry(0.075, 0.015, 8, 18, Math.PI), shaft, 0, 1.33, 0.07); hd.rotation.set(0, 0, 0);
  const sc = new THREE.Shape(); sc.moveTo(-0.19, 0); sc.lineTo(0.19, 0); sc.lineTo(0.2, 0.32); sc.quadraticCurveTo(0, 0.38, -0.2, 0.32); sc.lineTo(-0.19, 0);
  const sg = new THREE.ExtrudeGeometry(sc, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }); sg.rotateX(-Math.PI / 2 + 0.35);
  const scoop = add(sg, blue, 0, 0.0, 0.0); scoop.rotation.y = 0; add(new THREE.BoxGeometry(0.4, 0.012, 0.03), steel, 0, 0.0, 0.0);
  add(new THREE.BoxGeometry(0.1, 0.05, 0.05), steel, 0, 0.28, 0.07);
  const hi = new THREE.Object3D(); hi.position.set(0, 1.18, 0.09); hi.rotation.set(0, 0, Math.PI / 2); hi.rotation.order = "YXZ"; g.add(hi);
  const lo = new THREE.Object3D(); lo.position.set(0, 0.7, 0.1); lo.rotation.set(0, 0, Math.PI / 2); g.add(lo);
  g.userData.hi = hi; g.userData.lo = lo; g.userData.noInk = true; return g;
}
export class Shoveller {
  a: Actor; shovel = snowShovel(); obj = new THREE.Group();
  /** pos: floor under the feet (world); heading: where the blade pushes */
  constructor(public pos: THREE.Vector3, public heading: number, who = "stan") { this.a = createActor(who); this.obj.add(this.a, this.shovel); }
  update(t: number, cam: THREE.Camera) {
    const T = 3.4, u = ((((t + 0.7) % T) + T) % T) / T, fx = Math.sin(this.heading), fz = Math.cos(this.heading), sx = fz, sz = -fx, S = F.wfxUtil.sst;
    const lift = S(0.5, 0.72, u) * (1 - S(0.78, 1.0, u));
    // blade tip in the walker's frame (forward, left, height): scrape out along the ground, lift and swing aside, bring it back
    const ff = u < 0.5 ? 0.45 + 0.85 * S(0, 0.5, u) : 1.3 - 0.85 * S(0.78, 1.0, u) - 0.25 * lift, sd = -0.75 * lift, y = 0.02 + 0.55 * lift;
    const tip = this.pos.clone().add(v3(fx * ff + sx * sd, y, fz * ff + sz * sd)), hip = this.pos.clone().add(v3(fx * 0.3, 1.0, fz * 0.3)), dir = hip.clone().sub(tip).normalize();
    // shovel frame: +y along the shaft (toward the hands), +z (the scoop) toward where the walker faces
    const fwd = v3(fx, 0, fz), zt = fwd.clone().addScaledVector(dir, -fwd.dot(dir)).normalize(), xt = new THREE.Vector3().crossVectors(dir, zt).normalize();
    this.shovel.position.copy(tip); this.shovel.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xt, dir, zt)); this.shovel.updateMatrixWorld(true);
    this.a.position.copy(this.pos);
    this.a.pose = { heading: this.heading, face: "rest", bend: 0.5 * (1 - lift * 0.6), lookAt: tip, right: { obj: this.shovel.userData.hi as THREE.Object3D, hand: { grip: 0.02 } }, left: { obj: this.shovel.userData.lo as THREE.Object3D, hand: { grip: 0.02 } } };
    this.a.update(t, cam as THREE.PerspectiveCamera);
  }
}

// ------------------------------------------------------------------------------------------------ gutter icicles + a sparkling drip
export class GutterIce {
  obj = new THREE.Group(); private drips: { tip: THREE.Vector3; ph: number; per: number; len: number }[] = []; private spark: THREE.Mesh[] = []; private drop: THREE.Mesh[] = [];
  /** rows: a gutter / cornice edge from a to b (world), icicles hang from it; `face` = outward normal (xz) */
  constructor(rows: { a: THREE.Vector3; b: THREE.Vector3 }[], seed = 1) {
    const geo: THREE.BufferGeometry[] = [], M = F.iceMat();
    rows.forEach((row, ri) => { const L = row.a.distanceTo(row.b), n = Math.max(3, Math.floor(L * 2.4));
      for (let i = 0; i < n; i++) { if (hash(i, ri, seed) < 0.18) continue; const k = (i + hash(i, ri, seed + 4) * 0.8) / n, len = 0.06 + Math.pow(hash(i, ri, seed + 9), 1.7) * 0.5, r = 0.009 + len * 0.045;
        const c = new THREE.ConeGeometry(r, len, 6); c.rotateX(Math.PI); const p = row.a.clone().lerp(row.b, k); c.translate(p.x, p.y - len / 2 - 0.02, p.z); geo.push(c);
        if (len > 0.28 && this.drips.length < 7) this.drips.push({ tip: v3(p.x, p.y - len - 0.02, p.z), ph: hash(i, ri, 12) * 4, per: 2.6 + hash(i, ri, 13) * 2, len }); } });
    if (geo.length) { const merged = mergeBuf(geo); const m = new THREE.Mesh(merged, M); m.castShadow = false; m.receiveShadow = false; m.userData.noInk = true; m.frustumCulled = false; this.obj.add(m); }
    const sm = new THREE.MeshBasicMaterial({ map: starTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: "#ffffff", toneMapped: false }); sm.userData.noInk = true;
    const dm = new THREE.MeshStandardMaterial({ color: "#dff1ff", roughness: 0.05, transparent: true, opacity: 0.8, emissive: new THREE.Color("#bfe3ff"), emissiveIntensity: 0.6 }); dm.userData.noInk = true;
    this.drips.forEach(() => { const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sm.clone()); s.renderOrder = 8; s.userData.noInk = true; this.obj.add(s); this.spark.push(s);
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), dm); d.userData.noInk = true; this.obj.add(d); this.drop.push(d); });
  }
  update(t: number, cam: THREE.Camera) {
    this.drips.forEach((d, i) => { const a = (((t + d.ph) % d.per) + d.per) % d.per, s = this.spark[i], dr = this.drop[i];
      // swell at the tip, release, fall 0.5 m, a glint when it lets go
      const swell = F.wfxUtil.sst(0, 0.8 * d.per * 0.6, a), fall = a > d.per * 0.6 ? (a - d.per * 0.6) : -1;
      dr.visible = swell > 0.15; dr.scale.setScalar(0.5 + 0.7 * swell); dr.position.copy(d.tip).add(v3(0, fall >= 0 ? -(0.5 * 9.8 * fall * fall) : 0.006, 0)); if (fall > 0.35) dr.visible = false;
      const g = fall >= 0 ? Math.exp(-fall * 5) : 0.25 * Math.sin(a * 6) * Math.sin(a * 6) * swell; s.visible = g > 0.02; s.position.copy(d.tip).add(v3(0, 0.01, 0)); s.quaternion.copy(cam.quaternion); s.scale.setScalar(0.1 + 0.18 * g); (s.material as THREE.MeshBasicMaterial).opacity = Math.min(1, g * 1.4); });
  }
}
function mergeBuf(geos: THREE.BufferGeometry[]) { let n = 0, ni = 0; for (const g of geos) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = new Uint32Array(ni); let o = 0, oi = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); const ix = g.index!; for (let i = 0; i < ix.count; i++) idx[oi++] = ix.getX(i) + o; o += g.attributes.position.count; }
  const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.BufferAttribute(pos, 3)); m.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); m.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); m.setIndex(new THREE.BufferAttribute(idx, 1)); return m; }
let _star: THREE.CanvasTexture | null = null;
function starTex() { if (_star) return _star; const c = cnv(64, 64), g = c.getContext("2d")!; const gr = g.createRadialGradient(32, 32, 0, 32, 32, 14); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = 2.5; g.lineCap = "round"; g.beginPath(); g.moveTo(32, 2); g.lineTo(32, 62); g.moveTo(2, 32); g.lineTo(62, 32); g.stroke(); g.lineWidth = 1.4; g.beginPath(); g.moveTo(14, 14); g.lineTo(50, 50); g.moveTo(50, 14); g.lineTo(14, 50); g.stroke();
  _star = new THREE.CanvasTexture(c); _star.colorSpace = THREE.SRGBColorSpace; return _star; }
void sst;

// ------------------------------------------------------------------------------------------------ spring: grass tufts through the thaw
/** clumps of fresh grass blades (instanced): along wall bases, kerbs and in the cracks of the pavement. `pts` = [x, y, z, size] */
export function grassTufts(pts: [number, number, number, number][], seed = 5): THREE.InstancedMesh {
  const blades: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + hash(i, 1, seed), r = 0.03 + 0.05 * hash(i, 2, seed), h = 0.16 + 0.2 * hash(i, 3, seed); const c = new THREE.ConeGeometry(0.014, h, 4); c.translate(0, h / 2, 0);
    c.rotateZ((hash(i, 4, seed) - 0.5) * 0.7); c.rotateY(a); c.translate(Math.cos(a) * r, 0, Math.sin(a) * r); blades.push(c); }
  const geo = mergeBuf(blades.map((b) => { const n = b.toNonIndexed(); n.setIndex(Array.from({ length: n.attributes.position.count }, (_, k) => k)); return n; }));
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 }); m.userData.noInk = true;
  const im = new THREE.InstancedMesh(geo, m, pts.length), mat = new THREE.Matrix4(), col = new THREE.Color();
  pts.forEach(([x, y, z, sz], i) => { mat.compose(v3(x, y, z), new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), hash(i, 7, seed) * 6.28), v3(sz, sz * (0.8 + 0.5 * hash(i, 8, seed)), sz)); im.setMatrixAt(i, mat);
    col.setHSL(0.24 + 0.06 * hash(i, 9, seed), 0.62, 0.3 + 0.16 * hash(i, 10, seed)); im.setColorAt(i, col); });
  im.castShadow = true; im.receiveShadow = true; im.userData.noInk = true; im.frustumCulled = false; return im;
}
