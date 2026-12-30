// Real everyday cars converted from the Webots vehicle library (github.com/cyberbotics/webots). Only models whose own
// files carry an open licence are used (most other Webots cars say "Licensed for use only with Webots"):
//   Tesla Model 3 (body, details, windows, wheel: CC BY 4.0, credit "Tesla Model 3 model: Cyberbotics / Webots, CC BY 4.0")
//   Mercedes-Benz Sprinter (Apache License 2.0).
// The GLBs (public/winter/cars/w_*.glb) hold the bodies; wheels are built here from the Webots wheel sizes.
// Car space matches cars.ts: +x front, +z right, y up, ground at y = 0.
// Glass is see-through (clear windshield and windows); cars with no modelled cabin get seats, a dash and a wheel.
// A snow map (w_*.snow.json, made by snowmap.py) puts snow only on roof, hood and trunk, never on glass.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { staticFile } from "remotion";
import { blob } from "./sets/winterTown";

export type RealCar = "teslamodel3" | "mercedesbenzsprinter";
export const REAL_CARS: RealCar[] = ["teslamodel3", "mercedesbenzsprinter"];
let teslaWheel: THREE.Group | null = null;
type Snow = { x0: number; z0: number; cell: number; nx: number; nz: number; h: number[] };
type Src = { scene: THREE.Group; extras: Record<string, unknown>; snow?: Snow };
const SRC = new Map<RealCar, Src>();
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
let started = false;
/** Start loading every car (call once at module load of the set that uses them). */
export function preloadRealCars(dir = "winter/cars/") {
  if (started) return; started = true;
  for (const n of REAL_CARS) PRE.push(Promise.all([
    new GLTFLoader().loadAsync(staticFile(`${dir}w_${n}.glb`)),
    fetch(staticFile(`${dir}w_${n}.snow.json`)).then((r) => (r.ok ? r.json() : undefined)).catch(() => undefined),
  ]).then(([g, snow]) => { prep(g.scene); splitSteering(g.scene, FIX[n]); if (n === "teslamodel3") fixTeslaLights(g.scene); SRC.set(n, { scene: g.scene, extras: (g.parser.json.scenes?.[0]?.extras ?? {}) as Record<string, unknown>, snow }); }));
  PRE.push(new GLTFLoader().loadAsync(staticFile(`${dir}w_teslawheel.glb`)).then((g) => {
    prep(g.scene); const w = new THREE.Group(); w.add(g.scene);
    // keep only the rim: the model's tyre is ~20-sided and shows its facets in close-ups, so a smooth lathe tyre replaces it
    g.scene.traverse((m) => { const mm = m as THREE.Mesh; if (!mm.isMesh) return; mm.geometry.computeBoundingBox(); const bb = mm.geometry.boundingBox!, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
      const src = mm.geometry.index ? mm.geometry.toNonIndexed() : mm.geometry, P = src.attributes.position, keep: number[] = [];
      for (let t = 0; t < P.count; t += 3) { let rmax = 0; for (let k = 0; k < 3; k++) rmax = Math.max(rmax, Math.hypot(P.getX(t + k) - cx, P.getZ(t + k) - cz)); if (rmax < 0.262) keep.push(t); }
      const ng = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(src.attributes)) { const A = a as THREE.BufferAttribute, out = new Float32Array(keep.length * 3 * A.itemSize);
        keep.forEach((t, i) => { for (let k = 0; k < 3; k++) for (let c = 0; c < A.itemSize; c++) out[(i * 3 + k) * A.itemSize + c] = A.array[(t + k) * A.itemSize + c]; }); ng.setAttribute(name, new THREE.BufferAttribute(out, A.itemSize)); }
      mm.geometry = ng; });
    const b = new THREE.Box3().setFromObject(g.scene), c = b.getCenter(new THREE.Vector3()); g.scene.position.sub(c);
    w.rotation.x = Math.PI / 2; const o = new THREE.Group(); o.add(w);   // thin axis (y) -> z
    g.scene.traverse((m) => { const mm = m as THREE.Mesh; if (mm.isMesh) { const mt = mm.material as THREE.MeshStandardMaterial; if (!mt.metalnessMap && mt.metalness > 0.9 && mt.roughness < 0.1) { mt.roughness = 0.35; } mt.envMapIntensity = 1.2; } });
    teslaWheel = o;
  }).catch(() => undefined));
}

// per-car facts the protos leave out: wheels, where the driver's head is, the modelled steering wheel (centre, axis
// toward the driver in the x-y plane, radius) and passenger head spots (front passenger first, then the rows behind)
type Fix = { tire?: number; width?: number; track?: number; rim?: number; spokes?: number; cabin: boolean; seat: V3n; head: V3n; sw: { c: V3n; ax: [number, number]; r: number }; pax: V3n[] };
type V3n = [number, number, number];
const FIX: Record<RealCar, Fix> = {
  teslamodel3: { tire: 0.36, width: 0.235, rim: 0.24, spokes: 5, cabin: true, seat: [0.08, 0.46, 0.37], head: [0.1, 1.05, -0.37],
    sw: { c: [0.685, 0.84, -0.37], ax: [-0.95, 0.3125], r: 0.2 }, pax: [[0.1, 1.0, 0.37], [-0.84, 1.0, -0.4], [-0.84, 1.0, 0.4], [-0.84, 1.0, 0]] },
  mercedesbenzsprinter: { tire: 0.36, width: 0.215, track: 1.72, rim: 0.2, spokes: 6, cabin: true, seat: [1.62, 1.08, 0.47], head: [1.02, 1.66, -0.45],
    sw: { c: [1.73, 1.47, -0.47], ax: [-0.922, 0.388], r: 0.2 }, pax: [[1.02, 1.58, 0.45], [0.22, 1.56, -0.5], [0.22, 1.56, 0.5], [-0.7, 1.56, -0.5], [-0.7, 1.56, 0.5], [0.22, 1.56, 0], [-0.7, 1.56, 0]] },
};
/** Cut the modelled steering wheel out of the cabin mesh and hang it on a pivot ("steerPivot" > "steerSpin") so it can turn. */
function splitSteering(scene: THREE.Group, fx: Fix) {
  const c = new THREE.Vector3(...fx.sw.c), az = new THREE.Vector3(fx.sw.ax[0], fx.sw.ax[1], 0).normalize(), axx = new THREE.Vector3(0, 0, 1), ay = new THREE.Vector3().crossVectors(az, axx);
  const M = new THREE.Matrix4().makeBasis(axx, ay, az).setPosition(c), inv = M.clone().invert(), v = new THREE.Vector3();
  const pivot = new THREE.Group(); pivot.name = "steerPivot"; pivot.applyMatrix4(M); const spin = new THREE.Group(); spin.name = "steerSpin"; pivot.add(spin);
  const meshes: THREE.Mesh[] = []; scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  for (const m of meshes) {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, P = g.attributes.position as THREE.BufferAttribute, inW: number[] = [], rest: number[] = [];
    for (let t = 0; t < P.count; t += 3) { let ok = true; for (let k = 0; k < 3 && ok; k++) { v.fromBufferAttribute(P, t + k).applyMatrix4(inv); ok = Math.hypot(v.x, v.y) < fx.sw.r + 0.03 && Math.abs(v.z) < 0.05; } (ok ? inW : rest).push(t); }
    if (inW.length < 60) continue;
    const pick = (list: number[]) => { const ng = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) { const A = a as THREE.BufferAttribute, out = new Float32Array(list.length * 3 * A.itemSize);
      list.forEach((t, i) => { for (let k = 0; k < 3 * A.itemSize; k++) out[i * 3 * A.itemSize + k] = A.array[t * A.itemSize + k]; }); ng.setAttribute(name, new THREE.BufferAttribute(out, A.itemSize)); } return ng; };
    const wg = pick(inW); wg.applyMatrix4(inv); m.geometry = pick(rest);
    const wm = new THREE.Mesh(wg, m.material); wm.name = "steerMesh"; spin.add(wm);
  }
  if (spin.children.length) scene.add(pivot);
}

// the Tesla atlas paints the lamp areas blue (Webots colours them through a separate lights proto): make them red lenses
function fixTeslaLights(scene: THREE.Group) {
  scene.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || o.name !== "part3") return;
    const mat = m.material as THREE.MeshStandardMaterial, img = mat.map?.image as CanvasImageSource & { width: number; height: number } | undefined; if (!img) return;
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d")!; g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const r = a[i], gg = a[i + 1], b = a[i + 2];
      if (b > 120 && b > r * 1.8 + 30 && b > gg * 1.15) { const k = b / 255; a[i] = 150 + 70 * k; a[i + 1] = 12 + 20 * k; a[i + 2] = 18 + 20 * k; } }
    g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mat.map = t; mat.needsUpdate = true;
  });
}

function prep(scene: THREE.Group) {
  scene.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const mat = m.material as THREE.MeshStandardMaterial, ex = (mat.userData ?? {}) as { crease?: number };
    const crease = typeof ex.crease === "number" && ex.crease > 0 ? ex.crease : 0.35;
    m.geometry = toCreasedNormals(m.geometry, Math.max(0.25, crease));
    mat.flatShading = false; mat.needsUpdate = true;
  });
}

// tinted car glass: dark enough to read as glass, sky reflections on top, the driver still shows through
const glass = () => new THREE.MeshPhysicalMaterial({ color: "#0a1015", roughness: 0.0, metalness: 0, transparent: true, opacity: 0.36,
  envMapIntensity: 2.6, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0, depthWrite: false, side: THREE.DoubleSide });
const roofGlass = new THREE.MeshPhysicalMaterial({ color: "#05080b", roughness: 0.0, transparent: true, opacity: 0.9, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0, depthWrite: false, side: THREE.DoubleSide });
const roofSplit = new WeakMap<THREE.BufferGeometry, [THREE.BufferGeometry, THREE.BufferGeometry | null]>(), roofSplitW = new WeakMap<THREE.BufferGeometry, [THREE.BufferGeometry, THREE.BufferGeometry | null]>();
// wide: the whole raked windscreen goes with the roof too (its normal sits right on the 0.9 line, so the plain split left a sawtooth of
// roof and glass triangles at the header); the caller then cuts roof from windscreen on a straight line in its shader (the cruiser)
function splitRoof(g0: THREE.BufferGeometry, wide = false): [THREE.BufferGeometry, THREE.BufferGeometry | null] {
  const cache = wide ? roofSplitW : roofSplit, hit = cache.get(g0); if (hit) return hit;
  const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position as THREE.BufferAttribute, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), up: number[] = [], side: number[] = [];
  g.computeBoundingBox(); const top = g.boundingBox!.max.y, cx = (g.boundingBox!.min.x + g.boundingBox!.max.x) / 2;
  for (let t = 0; t < P.count; t += 3) { a.fromBufferAttribute(P, t); b.fromBufferAttribute(P, t + 1).sub(a); c.fromBufferAttribute(P, t + 2).sub(a); const n = b.cross(c).normalize(); ((Math.abs(n.y) > 0.9 && a.y > top - 0.1) || (wide && n.y * Math.sign(n.y) > 0.45 && a.y > top - 0.45 && a.x > cx) ? up : side).push(t); }
  const pick = (list: number[]) => { const ng = new THREE.BufferGeometry(); for (const [name, at] of Object.entries(g.attributes)) { const A = at as THREE.BufferAttribute, out = new Float32Array(list.length * 3 * A.itemSize);
    list.forEach((t, i) => { for (let k = 0; k < 3 * A.itemSize; k++) out[i * 3 * A.itemSize + k] = A.array[t * A.itemSize + k]; }); ng.setAttribute(name, new THREE.BufferAttribute(out, A.itemSize)); } return ng; };
  const res: [THREE.BufferGeometry, THREE.BufferGeometry | null] = up.length > 6 ? [pick(side), pick(up)] : [g0, null]; cache.set(g0, res); return res;
}
const rubber = new THREE.MeshStandardMaterial({ color: "#1e1e20", roughness: 0.82, envMapIntensity: 0.6 });
const groove = new THREE.MeshStandardMaterial({ color: "#0b0b0c", roughness: 1 });
const alloy = new THREE.MeshStandardMaterial({ color: "#c9cdd3", metalness: 1, roughness: 0.28 });
const dark = new THREE.MeshStandardMaterial({ color: "#26282c", metalness: 0.4, roughness: 0.5 });
const seatM = new THREE.MeshStandardMaterial({ color: "#2a2a2d", roughness: 0.9 });
const dashM = new THREE.MeshStandardMaterial({ color: "#1c1d20", roughness: 0.7 });

/** Just the tyre (smooth lathe + tread grooves), axle along z. */
function tyre(R: number, W: number, r0: number) {
  const g = new THREE.Group(), k = 0.35 * W, prof: THREE.Vector2[] = [];
  const pts: [number, number][] = [[r0, -W / 2 + 0.02], [r0 + 0.02, -W / 2], [R - k, -W / 2], [R - k * 0.3, -W / 2 + k * 0.25], [R, -W / 2 + k], [R, W / 2 - k], [R - k * 0.3, W / 2 - k * 0.25], [R - k, W / 2], [r0 + 0.02, W / 2], [r0, W / 2 - 0.02]];
  for (const [r, y] of pts) prof.push(new THREE.Vector2(r, y));
  const t = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), rubber); t.rotation.x = Math.PI / 2; g.add(t);
  for (const s of [-0.3, -0.1, 0.1, 0.3]) { const gr = new THREE.Mesh(new THREE.TorusGeometry(R + 0.0005, 0.007, 4, 96), groove); gr.position.z = s * W; g.add(gr); }
  g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; o.userData.noInk = true; }); return g;
}
/** One wheel, axle along z, centred at the origin. */
function wheel(R: number, W: number, rimR: number, spokes: number, side: number) {
  const g = new THREE.Group(), r0 = rimR * 0.98, k = 0.35 * W;
  const prof: THREE.Vector2[] = [];
  const pts: [number, number][] = [[r0, -W / 2], [R - k, -W / 2], [R - k * 0.3, -W / 2 + k * 0.25], [R, -W / 2 + k], [R, W / 2 - k], [R - k * 0.3, W / 2 - k * 0.25], [R - k, W / 2], [r0, W / 2]];
  for (const [r, y] of pts) prof.push(new THREE.Vector2(r, y));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(prof, 56), rubber); tire.rotation.x = Math.PI / 2; g.add(tire);
  // tread grooves
  for (const s of [-0.18, 0.18]) { const gr = new THREE.Mesh(new THREE.TorusGeometry(R + 0.001, 0.006, 4, 64), new THREE.MeshStandardMaterial({ color: "#0c0c0d", roughness: 1 })); gr.position.z = s * W; g.add(gr); }
  // rim: barrel, face ring, spokes, hub (face on the outer side = +z * side)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, W * 0.9, 40, 1, true), dark); barrel.rotation.x = Math.PI / 2; g.add(barrel);
  const face = side * W * 0.34;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(rimR * 0.97, rimR * 0.06, 8, 48), alloy); lip.position.z = face; g.add(lip);
  const back = new THREE.Mesh(new THREE.CircleGeometry(rimR * 0.95, 32), dark); back.position.z = face - side * W * 0.3; back.rotation.y = side > 0 ? 0 : Math.PI; g.add(back);
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2, sp = new THREE.Mesh(new THREE.BoxGeometry(rimR * 0.82, rimR * 0.2, rimR * 0.12), alloy);
    sp.position.set(Math.cos(a) * rimR * 0.5, Math.sin(a) * rimR * 0.5, face - side * 0.01); sp.rotation.z = a; g.add(sp);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.24, rimR * 0.27, 0.05, 24), alloy); hub.rotation.x = Math.PI / 2; hub.position.z = face; g.add(hub);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(rimR * 0.12, 20), dark); cap.position.z = face + side * 0.026; cap.rotation.y = side > 0 ? 0 : Math.PI; g.add(cap);
  g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; o.userData.noInk = true; });
  return g;
}

function snowMesh(s: Snow, m: THREE.Material) {
  const pos: number[] = [], idx: number[] = [], id = new Int32Array(s.nx * s.nz).fill(-1);
  for (let i = 0; i < s.nx; i++) for (let k = 0; k < s.nz; k++) { const h = s.h[i * s.nz + k]; if (h < 0) continue; id[i * s.nz + k] = pos.length / 3; pos.push(s.x0 + (i + 0.5) * s.cell, h, s.z0 + (k + 0.5) * s.cell); }
  for (let i = 0; i < s.nx - 1; i++) for (let k = 0; k < s.nz - 1; k++) {
    const a = id[i * s.nz + k], b = id[(i + 1) * s.nz + k], c = id[i * s.nz + k + 1], d = id[(i + 1) * s.nz + k + 1];
    if (a >= 0 && b >= 0 && c >= 0) idx.push(a, c, b); if (b >= 0 && c >= 0 && d >= 0) idx.push(b, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; o.userData.noInk = true; return o;
}

function cabin(g: THREE.Group, seat: [number, number, number]) {
  const [sx, sy, sz] = seat;
  for (const z of [-sz, sz]) {
    const cush = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.48), seatM); cush.position.set(sx, sy, z); g.add(cush);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.48), seatM); back.position.set(sx - 0.27, sy + 0.34, z); back.rotation.z = 0.2; g.add(back);
    const rest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.26), seatM); rest.position.set(sx - 0.36, sy + 0.78, z); rest.rotation.z = 0.15; g.add(rest);
  }
  const rear = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 1.25), seatM); rear.position.set(sx - 0.95, sy + 0.02, 0); g.add(rear);
  const rb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 1.25), seatM); rb.position.set(sx - 1.22, sy + 0.34, 0); rb.rotation.z = 0.2; g.add(rb);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 1.35), dashM); dash.position.set(sx + 0.95, sy + 0.38, 0); g.add(dash);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 32), dashM); sw.position.set(sx + 0.62, sy + 0.45, -sz); sw.rotation.set(0, Math.PI / 2, 0); sw.rotateX(-0.45); g.add(sw);
  g.traverse((o) => { o.userData.noInk = true; o.receiveShadow = true; });
}

// ---- drivers: the winter cast (winter-short/chars/cast.py, the ninja short's kit: round white heads, brows, thick ink,
// bell bodies), PNGs in public/winter/cast/<name>[_face].png, 900x1185 px with the head centre at (450, 300) and the
// head 309 px wide. A card turns to the camera; its origin is the head centre. Head ~0.34 m wide in the seat.
const dImgs = new Map<string, THREE.Texture>();
const castFile = (who: string, face: string) => `${who}${face ? "_" + face : ""}`;
const DRV_DIR = "winter/castdrv/", PAX_DIR = "winter/cast/";   // drivers are drawn without arms: 3D arms hold the wheel
function preCast(dir: string, who: string, face: string) {
  if (face !== "back") preCast(dir, who, "back");   // the back of the head, for shots from behind the car
  const n = dir + castFile(who, face); if (dImgs.has(n)) return; dImgs.set(n, new THREE.Texture());
  PRE.push(new THREE.TextureLoader().loadAsync(staticFile(`${n}.png`)).then((x) => { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; dImgs.set(n, x); }).catch(() => undefined));
}
/** queue a driver's PNG (call at module load). face: "", "blink", "talk", "m_shock", "m_worried", "m_angry", "m_happy", "m_smirk" */
export const preloadDriver = (who: string, face = "") => preCast(DRV_DIR, who, face);
/** queue a passenger's PNG (kids: timmy, sam, leo, max; faces "", "blink", "m_happy", "m_shock", "m_worried") */
export const preloadPax = (who: string, face = "") => preCast(PAX_DIR, who, face);
export type Face = string;
function card(dir: string, who: string, face: string, head = 0.27) {
  const g = new THREE.Group(), tex = dImgs.get(dir + castFile(who, face)); if (!tex || !tex.image) return g;
  // only the top 740 px (head, chest, hands): the legs would poke out under a car floor
  const ROWS = 740, k = head / 309, W = 900 * k, H = ROWS * k;
  const crop = (x: THREE.Texture) => { const c = x.clone(); c.repeat.set(1, ROWS / 1185); c.offset.set(0, 1 - ROWS / 1185); c.needsUpdate = true; return c; };
  const bt = dImgs.get(dir + castFile(who, "back")), t = crop(tex), tb = bt && bt.image ? crop(bt) : t;
  const geo = new THREE.PlaneGeometry(W, H).translate(0, H / 2 - 300 * k, 0);
  const mat = charMat(t, "#ffffff");
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 1; m.userData.noInk = true; m.receiveShadow = true;
  g.add(shadowTwin(geo, () => mat.map));
  const v = new THREE.Vector3();
  m.onBeforeRender = (_r, _s, cam) => { if (!m.parent) return; v.setFromMatrixPosition(cam.matrixWorld); m.parent.worldToLocal(v);
    const dx = v.x - m.position.x, dz = v.z - m.position.z; m.rotation.set(0, Math.atan2(dx, dz), 0); m.updateMatrixWorld();
    // the car faces +x: a camera behind the seats sees the back of the head
    mat.map = dx < -0.35 * Math.abs(dz) ? tb : t; };
  g.add(m); g.userData.card = m; return g;
}
// ---- contact shadow: the soft occlusion right under the shoes, made from the drawing's own feet. The bottom band of the
// PNG (boots and lower legs) is read once per texture: each column's ink, weighted toward the floor line, gives a profile
// across the figure, which is blurred and spread into a small ground patch. So two boots give two dark pools, a raised
// foot in a walk frame gives a fainter one, and the patch turns with the card. Its strength does not depend on the sun,
// so a figure standing in shade is still grounded; in sun it sits under the cast shadow like real ambient occlusion.
const contactCache = new WeakMap<object, THREE.Texture>();
export function contactTex(t: THREE.Texture | null, FEET: number): THREE.Texture | null {
  const img = t?.image as CanvasImageSource | undefined; if (!img) return null;
  const hit = contactCache.get(img as object); if (hit) return hit;
  const BW = 225, BH = 30, band = document.createElement("canvas"); band.width = BW; band.height = BH;
  const bx = band.getContext("2d", { willReadFrequently: true })!; bx.drawImage(img, 0, FEET - 110, 900, 120, 0, 0, BW, BH);
  const px = bx.getImageData(0, 0, BW, BH).data, prof = new Float32Array(BW);
  for (let x = 0; x < BW; x++) { let a = 0; for (let y = 0; y < BH; y++) a += (px[(y * BW + x) * 4 + 3] / 255) * Math.pow((y + 1) / BH, 3); prof[x] = a; }
  const blur = (src: Float32Array, r: number) => { const o = new Float32Array(src.length); for (let x = 0; x < src.length; x++) { let a = 0, w = 0; for (let d = -r; d <= r; d++) { const i = x + d; if (i < 0 || i >= src.length) continue; const k = Math.exp(-(d * d) / (r * r * 0.5)); a += src[i] * k; w += k; } o[x] = a / w; } return o; };
  const tight = blur(prof, 3), wide = blur(prof, 12); let mx = 1e-6; for (let x = 0; x < BW; x++) mx = Math.max(mx, tight[x]);
  const OW = 128, OH = 64, data = new Uint8Array(OW * OH * 4);
  for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
    const sx = Math.min(BW - 1, Math.floor((x / OW) * BW)), dz = (y - OH * 0.5) / (OH * 0.5);
    const core = (tight[sx] / mx) * Math.exp(-dz * dz * 9), halo = (wide[sx] / mx) * Math.exp(-dz * dz * 2.2) * 0.45;
    const v = Math.round(255 * Math.min(1, core * 0.85 + halo)), o = (y * OW + x) * 4; data[o] = data[o + 1] = data[o + 2] = v; data[o + 3] = 255;
  }
  const ct = new THREE.DataTexture(data, OW, OH, THREE.RGBAFormat); ct.magFilter = ct.minFilter = THREE.LinearFilter; ct.needsUpdate = true;
  contactCache.set(img as object, ct); return ct;
}
/** Contact shadow patch for a standing card: follows the card's yaw and current texture, fades as the card hops up. */
export function contactShadow(card: THREE.Mesh, mat: THREE.MeshStandardMaterial, W: number, FEET: number) {
  const depth = W * 0.3, cm = new THREE.MeshBasicMaterial({ color: "#05060a", transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const d = new THREE.Mesh(new THREE.PlaneGeometry(W, depth).rotateX(-Math.PI / 2), cm); d.position.y = 0.004; d.renderOrder = 0; d.userData.noInk = true;
  let last: THREE.Texture | null = mat.map; cm.alphaMap = contactTex(last, FEET);
  d.onBeforeRender = () => { if (mat.map !== last) { last = mat.map; cm.alphaMap = contactTex(last, FEET); cm.needsUpdate = true; }
    d.rotation.y = card.rotation.y; const lift = Math.max(0, card.position.y); cm.opacity = 0.85 * Math.max(0, 1 - lift / 0.35); d.scale.setScalar(1 + lift * 1.2); };
  return d;
}
/** A standing character card (whole figure, feet at the origin), turned to the camera. head = head width in metres. */
export function standCard(who: string, face = "", head = 0.4) {
  const g = new THREE.Group(), tex = dImgs.get(PAX_DIR + castFile(who, face)); if (!tex || !tex.image) return g;
  const k = head / 309, W = 900 * k, H = 1185 * k, FEET = 1117;
  const geo = new THREE.PlaneGeometry(W, H).translate(0, H / 2 - (1185 - FEET) * k, 0), mat = charMat(tex);
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true;
  m.userData.noInk = true; m.renderOrder = 1; const v = new THREE.Vector3();
  m.onBeforeRender = (_r, _s, cam) => { if (!m.parent) return; v.setFromMatrixPosition(cam.matrixWorld); m.parent.worldToLocal(v); m.rotation.set(0, Math.atan2(v.x - m.position.x, v.z - m.position.z), 0); m.updateMatrixWorld(); };
  g.add(m, shadowTwin(geo, () => mat.map), contactShadow(m, mat, W, FEET)); g.userData.card = m; g.userData.mat = mat; return g;
}

// ---- character cards that live in the scene's light: lit by the same sun, sky and reflections as the set, shaded by
// the shadows they stand in, and casting their own silhouette shadow. The visible card turns to the camera; a hidden
// twin turns to the sun in the shadow pass only, so the shadow is the figure's real outline (pose, walk frame, arms)
// stretched along the light, starting at the feet.
/** Lit card material: PBR, matte, with the shading normal bent toward world-up so the flat drawing takes the sky and
 *  sun like an upright body would, whichever way the card faces. */
export function charMat(map: THREE.Texture | null, tint = "#ffffff") {
  const m = new THREE.MeshStandardMaterial({ map, color: tint, roughness: 0.92, metalness: 0, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, envMapIntensity: 1.0 });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>",
    `#include <normal_fragment_maps>
  {
    // shade the flat drawing like a rounded body: across the figure (card centre = body centre at u 0.5) the normal
    // turns from the camera toward the sides, then leans up so the sky lights it from above. The side of the body that
    // faces the sun is brighter and the far side falls into soft shade, as on a real torso.
    vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    vec3 rt = normalize(cross(upV, normal));
    #ifdef USE_MAP
      float r = clamp((vMapUv.x - 0.5) / 0.25, -1.0, 1.0);
    #else
      float r = 0.0;
    #endif
    vec3 rn = normalize(normal * sqrt(max(1.0 - 0.85 * r * r, 0.05)) + rt * r * 0.92);
    normal = normalize(mix(rn, upV, 0.42));
  }`); };
  m.customProgramCacheKey = () => "charMat"; m.userData.noInk = true; return m;
}
const _sd = new THREE.Vector3(), _q = new THREE.Quaternion();
/** The hidden sun-facing twin of a card (same geometry, shares the card's texture through getMap). */
export function shadowTwin(geo: THREE.BufferGeometry, getMap: () => THREE.Texture | null) {
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 }));
  m.castShadow = true; m.receiveShadow = false; m.customDepthMaterial = depth; m.userData.noInk = true; m.frustumCulled = false;
  m.onBeforeShadow = (_r, obj, _c, shadowCam) => {
    const mp = getMap(); if (depth.map !== mp) { depth.map = mp; depth.needsUpdate = true; }
    // face the sun: plane normal = horizontal direction toward the light, in the parent's space
    shadowCam.getWorldDirection(_sd).negate(); _sd.y = 0; if (_sd.lengthSq() < 1e-6) return; _sd.normalize();
    if (m.parent) { m.parent.getWorldQuaternion(_q).invert(); _sd.applyQuaternion(_q); }
    m.rotation.set(0, Math.atan2(_sd.x, _sd.z), 0); m.updateMatrixWorld(true);
    obj.modelViewMatrix.multiplyMatrices(shadowCam.matrixWorldInverse, obj.matrixWorld);
  };
  return m;
}
const INK = new THREE.MeshStandardMaterial({ color: "#1c1622", roughness: 0.9 });
const UP = new THREE.Vector3(0, 1, 0);
const armSeg = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 8), INK); m.userData.noInk = true; m.castShadow = true; return m; };
function place(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) { const d = new THREE.Vector3().subVectors(b, a), L = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(1, L, 1); }

export type RealOpts = { wideRoof?: boolean; color?: string; snow?: THREE.Material | false; lights?: boolean; driver?: { who: string; face?: string } | false; shadow?: boolean;
  /** passengers: seat = index into the car's passenger spots (0 = front passenger, then the rows behind) */
  pax?: { who: string; face?: string; seat: number; head?: number }[] };
/** Turn the front wheels (steer, radians, + = left), roll all wheels (roll = distance driven / tyre radius) and turn the steering wheel with the driver's hands. */
export function poseRealCar(car: THREE.Group, steer = 0, roll = 0) {
  const u = car.userData as { wheels?: { piv: THREE.Group; spin: THREE.Group; front: boolean }[]; steerSpin?: THREE.Object3D; arms?: () => void };
  for (const w of u.wheels ?? []) { if (w.front) w.piv.rotation.y = steer; w.spin.rotation.z = -roll; }
  if (u.steerSpin) { u.steerSpin.rotation.z = steer * 4.5; u.arms?.(); }
}
/** A real car, ready to place (rotation.y = PI/2 heads -z like cars.ts). */
export function makeRealCar(name: RealCar, opts: RealOpts = {}): THREE.Group {
  const out = new THREE.Group(); out.userData.driver = false; out.userData.kind = "real_" + name;
  const src = SRC.get(name); if (!src) return out;
  const body = src.scene.clone(true); out.add(body);
  const paint = opts.color ? new THREE.MeshPhysicalMaterial({ color: opts.color, metalness: 0.12, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.1 }) : null;
  const gl = glass(), roofs: [THREE.Mesh, THREE.BufferGeometry][] = [];
  body.traverse((o) => {
    const m = o as THREE.Mesh; o.userData.noInk = true; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true;
    const mat = m.material as THREE.MeshStandardMaterial, names = String(((mat.userData as { names?: string[] }).names ?? []).join(",") + "," + mat.name).toUpperCase();
    const isPaint = !!(mat.userData as { paint?: boolean }).paint || /COACHWORK|ROOF_AND_REAR|WING_MIRROR_FRAME|INTERSTICES/.test(names);
    if (/HIDER/.test(names)) { m.visible = false; return; }
    if (mat.map && !mat.metalnessMap && mat.metalness > 0.9 && mat.roughness < 0.05) { mat.metalness = 0.15; mat.roughness = 0.55; mat.normalMap = null; mat.needsUpdate = true; }
    const teslaBody = name === "teslamodel3" && o.name === "part1";
    if (/(^|,)(WINDOWS|INNER_WINDOWS)(,|$)/.test(names) || (mat.transparent && mat.opacity < 0.95 && !/LIGHT|INDICATOR/.test(names))) { const [sideG, roofG] = splitRoof(m.geometry, !!opts.wideRoof); m.geometry = sideG; m.material = gl; m.castShadow = false; m.renderOrder = 3;
      if (roofG) roofs.push([m, roofG]); return; }
    if (paint && teslaBody) { const pm = paint.clone(); pm.map = mat.map; pm.normalMap = mat.normalMap; pm.normalScale.copy(mat.normalScale); pm.aoMap = mat.aoMap; pm.aoMapIntensity = 1; m.material = pm; return; }
    if (paint && isPaint) { m.material = paint; return; }
    if (/MIRROR_GLASS|CENTRAL_MIRROR/.test(names)) { m.material = new THREE.MeshStandardMaterial({ color: "#dfe6ee", metalness: 1, roughness: 0.04 }); return; }
    if (opts.lights && /FRONT_LIGHT|HEADLIGHT/.test(names)) { const e = mat.clone(); e.emissive = new THREE.Color("#fff3d6"); e.emissiveIntensity = 1.4; m.material = e; }
  });
  for (const [m, rg] of roofs) { const r = new THREE.Mesh(rg, roofGlass); r.renderOrder = 4; r.userData.noInk = true; r.castShadow = true; m.parent!.add(r); r.position.copy(m.position); r.quaternion.copy(m.quaternion); r.scale.copy(m.scale); }
  const ex = src.extras as { wheelbase?: number; trackFront?: number | null; trackRear?: number | null; wheel?: Record<string, number> };
  const fx = FIX[name], w = ex.wheel ?? {};
  const R = fx.tire ?? w.tireRadius ?? 0.33, W = fx.width ?? w.thickness ?? 0.2, rimR = fx.rim ?? w.rimRadius ?? R * 0.66, spokes = fx.spokes ?? Math.round(w.rimBeamNumber ?? 5);
  const wb = ex.wheelbase ?? 2.7, tf = fx.track ?? ex.trackFront ?? 1.6, tr = fx.track ?? ex.trackRear ?? tf;
  const wheels: { piv: THREE.Group; spin: THREE.Group; front: boolean }[] = [];
  for (const [x, t] of [[wb / 2, tf], [-wb / 2, tr]] as [number, number][]) for (const s of [-1, 1]) {
    let wh: THREE.Object3D;
    if (name === "teslamodel3" && teslaWheel) { wh = new THREE.Group(); const rim = teslaWheel.clone(true); if (s < 0) rim.scale.z = -1; rim.traverse((q) => { q.castShadow = q.receiveShadow = true; q.userData.noInk = true; }); wh.add(rim, tyre(R, W, 0.245)); }
    else wh = wheel(R, W, rimR, spokes, s);
    // valve stem + cap so a rolling wheel reads as rolling
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 8), dark); valve.rotation.x = Math.PI / 2; valve.position.set(rimR * 0.93, 0, s * W * 0.36); valve.userData.noInk = true; wh.add(valve);
    const piv = new THREE.Group(), spin = new THREE.Group(); piv.position.set(x, R, (s * t) / 2); piv.add(spin); spin.add(wh); out.add(piv); wheels.push({ piv, spin, front: x > 0 });
  }
  out.userData.wheels = wheels;
  if (!fx.cabin) cabin(out, fx.seat);
  const steerSpin = body.getObjectByName("steerSpin") ?? null; out.userData.steerSpin = steerSpin;
  if (opts.driver) {
    const d = card(DRV_DIR, opts.driver.who, opts.driver.face ?? ""); d.position.set(...fx.head); out.add(d); out.userData.realDriver = d;
    if (steerSpin) {   // ball hands at ten and two on the rim (they turn with the wheel), ink arms from the shoulders
      const r = fx.sw.r - 0.012, hands = [-1, 1].map((sd) => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.027, 14, 10), INK); h.position.set(sd * r * 0.82, r * 0.57, 0.012); h.userData.noInk = true; h.castShadow = true; steerSpin.add(h); return h; });
      const segs = [armSeg(), armSeg(), armSeg(), armSeg()], elbows = [0, 1].map(() => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), INK); e.userData.noInk = true; return e; });
      const A = new THREE.Group(); A.add(...segs, ...elbows); out.add(A);
      const hp = new THREE.Vector3(), sh = new THREE.Vector3(), el = new THREE.Vector3();
      out.userData.arms = () => { out.updateMatrixWorld(true); [-1, 1].forEach((sd, i) => {
        hands[i].getWorldPosition(hp); out.worldToLocal(hp); sh.set(fx.head[0] + 0.03, fx.head[1] - 0.12, fx.head[2] + sd * 0.062);
        el.lerpVectors(sh, hp, 0.5); el.y -= 0.07; el.z += sd * 0.05; elbows[i].position.copy(el); place(segs[i * 2], sh, el); place(segs[i * 2 + 1], el, hp); }); };
      (out.userData.arms as () => void)();
    }
  }
  for (const px of opts.pax ?? []) { const sp = fx.pax[px.seat % fx.pax.length], hd = px.head ?? 0.22, c = card(PAX_DIR, px.who, px.face ?? "", hd); c.position.set(sp[0], sp[1] - (0.3 - hd) * 0.5, sp[2]); out.add(c); }
  if (opts.snow && src.snow) out.add(snowMesh(src.snow, opts.snow));
  const b = new THREE.Box3().setFromObject(body);
  // contact shadows: one soft blob under the body, a darker one where each tyre meets the road
  if (opts.shadow !== false) { const sh = blob((b.max.x - b.min.x) + 0.7, (b.max.z - b.min.z) + 0.55, 0.62); sh.position.set((b.max.x + b.min.x) / 2, 0.035, (b.max.z + b.min.z) / 2); out.add(sh);
    for (const [x, t] of [[wb / 2, tf], [-wb / 2, tr]] as [number, number][]) for (const s of [-1, 1]) { const c = blob(0.85, 0.42, 0.8); c.position.set(x, 0.037, (s * t) / 2); out.add(c); } }
  out.userData.len = b.max.x - b.min.x; out.userData.roofTop = b.max.y; out.userData.front = b.max.x; out.userData.rear = b.min.x;
  return out;
}
