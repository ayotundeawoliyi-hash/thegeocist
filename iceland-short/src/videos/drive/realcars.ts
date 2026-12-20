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
  ]).then(([g, snow]) => { prep(g.scene); if (n === "teslamodel3") fixTeslaLights(g.scene); SRC.set(n, { scene: g.scene, extras: (g.parser.json.scenes?.[0]?.extras ?? {}) as Record<string, unknown>, snow }); }));
  PRE.push(new GLTFLoader().loadAsync(staticFile(`${dir}w_teslawheel.glb`)).then((g) => {
    prep(g.scene); const w = new THREE.Group(); w.add(g.scene);
    const b = new THREE.Box3().setFromObject(g.scene), c = b.getCenter(new THREE.Vector3()); g.scene.position.sub(c);
    w.rotation.x = Math.PI / 2; const o = new THREE.Group(); o.add(w);   // thin axis (y) -> z
    g.scene.traverse((m) => { const mm = m as THREE.Mesh; if (mm.isMesh) { const mt = mm.material as THREE.MeshStandardMaterial; mt.metalness = 0.5; mt.roughness = 0.4; mt.color.set("#7d838b"); } });
    teslaWheel = o;
  }).catch(() => undefined));
}

// per-car wheel and cabin facts the protos leave out
const FIX: Record<RealCar, { tire?: number; width?: number; track?: number; rim?: number; spokes?: number; cabin: boolean; seat: [number, number, number] }> = {
  teslamodel3: { tire: 0.36, width: 0.235, rim: 0.24, spokes: 5, cabin: true, seat: [-0.22, 0.52, 0.37] },
  mercedesbenzsprinter: { tire: 0.36, width: 0.215, track: 1.72, rim: 0.2, spokes: 6, cabin: true, seat: [1.62, 1.08, 0.47] },
};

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

const glass = () => new THREE.MeshPhysicalMaterial({ color: "#0e151b", roughness: 0.02, metalness: 0, transparent: true, opacity: 0.18,
  envMapIntensity: 1.6, specularIntensity: 1, depthWrite: false, side: THREE.DoubleSide });
const rubber = new THREE.MeshStandardMaterial({ color: "#1b1b1d", roughness: 0.86 });
const alloy = new THREE.MeshStandardMaterial({ color: "#c9cdd3", metalness: 1, roughness: 0.28 });
const dark = new THREE.MeshStandardMaterial({ color: "#26282c", metalness: 0.4, roughness: 0.5 });
const seatM = new THREE.MeshStandardMaterial({ color: "#2a2a2d", roughness: 0.9 });
const dashM = new THREE.MeshStandardMaterial({ color: "#1c1d20", roughness: 0.7 });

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

// ---- drivers: the flat 2D cast from the Japan pointing short (pointing-short/chars, drawn by make_characters.py),
// seated, composed body + face (+ hat) on a card that turns to the camera. Head ~0.33 m wide in the seat.
import { MAN } from "../pointing/sprites";
const CARD_H = 2.34, BW = 800, BH = 1000, CW = 600, CH = 750, K = CW / BW;
const dImgs = new Map<string, HTMLImageElement>();
const loadImg = (n: string) => { if (dImgs.has(n)) return; const im = new Image(); dImgs.set(n, im);
  PRE.push(new Promise<void>((res) => { im.onload = () => res(); im.onerror = () => res(); im.src = staticFile(`pointing/chars/${n}.png`); })); };
/** queue the PNGs one driver needs (call at module load, before the first frame) */
export function preloadDriver(who: string, face: string) {
  const e = MAN[who]; if (!e) return; const pose = e.bodies.seat_wheel ? "seat_wheel" : e.bodies.seat_rest ? "seat_rest" : "rest";
  loadImg(`${who}_body_${pose}`); loadImg(`${who}_face_${e.faces.includes(face) ? face : e.faces[0]}`); if (e.hat) loadImg(`${who}_hat`);
}
export type Face = string;
function cardDriver(who: string, face: string, scale = 0.55) {
  const e = MAN[who], g = new THREE.Group(); if (!e) return g;
  const pose = e.bodies.seat_wheel ? "seat_wheel" : e.bodies.seat_rest ? "seat_rest" : "rest", fc = e.faces.includes(face) ? face : e.faces[0], b = e.bodies[pose];
  const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH; const c = cv.getContext("2d")!;
  const body = dImgs.get(`${who}_body_${pose}`); if (body?.complete) c.drawImage(body, 0, 0, CW, CH);
  const ox = (b.hx - e.head.hx) * K, oy = (b.hy - e.head.hy) * K, fw = e.head.w * K, fh = e.head.h * K;
  const f = dImgs.get(`${who}_face_${fc}`); if (f?.complete) c.drawImage(f, ox, oy, fw, fh);
  const h = dImgs.get(`${who}_hat`); if (h?.complete) c.drawImage(h, ox, oy, fw, fh);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const W = CARD_H * (BW / BH) * scale, H = CARD_H * scale;
  // card origin = head centre, so the head sits where the seat puts it
  const hx = ((b.hx - BW / 2) / BH) * CARD_H * scale, hy = ((BH / 2 - b.hy) / BH) * CARD_H * scale;
  const geo = new THREE.PlaneGeometry(W, H).translate(-hx, -hy, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, color: "#ececec" }));
  m.renderOrder = 1; m.userData.noInk = true;
  const v = new THREE.Vector3();
  m.onBeforeRender = (_r, _s, cam) => { if (!m.parent) return; v.setFromMatrixPosition(cam.matrixWorld); m.parent.worldToLocal(v); m.rotation.set(0, Math.atan2(v.x - m.position.x, v.z - m.position.z), 0); m.updateMatrixWorld(); };
  g.add(m); g.userData.card = m; return g;
}

export type RealOpts = { color?: string; snow?: THREE.Material | false; lights?: boolean; driver?: { who: string; face?: string } | false };
/** A real car, ready to place (rotation.y = PI/2 heads -z like cars.ts). */
export function makeRealCar(name: RealCar, opts: RealOpts = {}): THREE.Group {
  const out = new THREE.Group(); out.userData.driver = false; out.userData.kind = "real_" + name;
  const src = SRC.get(name); if (!src) return out;
  const body = src.scene.clone(true); out.add(body);
  const paint = opts.color ? new THREE.MeshPhysicalMaterial({ color: opts.color, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 }) : null;
  const gl = glass();
  body.traverse((o) => {
    const m = o as THREE.Mesh; o.userData.noInk = true; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true;
    const mat = m.material as THREE.MeshStandardMaterial, names = String(((mat.userData as { names?: string[] }).names ?? []).join(",") + "," + mat.name).toUpperCase();
    const isPaint = !!(mat.userData as { paint?: boolean }).paint || /COACHWORK|ROOF_AND_REAR|WING_MIRROR_FRAME|INTERSTICES/.test(names);
    if (/HIDER/.test(names)) { m.visible = false; return; }
    if (mat.map && mat.metalness > 0.9 && mat.roughness < 0.05) { mat.metalness = 0.15; mat.roughness = 0.55; mat.normalMap = null; mat.needsUpdate = true; }
    const teslaBody = name === "teslamodel3" && o.name === "part1";
    if (/(^|,)(WINDOWS|INNER_WINDOWS)(,|$)/.test(names) || (mat.transparent && mat.opacity < 0.95 && !/LIGHT|INDICATOR/.test(names))) { m.material = gl; m.castShadow = false; m.renderOrder = 3; return; }
    if (paint && teslaBody) { const pm = paint.clone(); pm.map = mat.map; m.material = pm; return; }
    if (paint && isPaint) { m.material = paint; return; }
    if (/MIRROR_GLASS|CENTRAL_MIRROR/.test(names)) { m.material = new THREE.MeshStandardMaterial({ color: "#dfe6ee", metalness: 1, roughness: 0.04 }); return; }
    if (opts.lights && /FRONT_LIGHT|HEADLIGHT/.test(names)) { const e = mat.clone(); e.emissive = new THREE.Color("#fff3d6"); e.emissiveIntensity = 1.4; m.material = e; }
  });
  const ex = src.extras as { wheelbase?: number; trackFront?: number | null; trackRear?: number | null; wheel?: Record<string, number> };
  const fx = FIX[name], w = ex.wheel ?? {};
  const R = fx.tire ?? w.tireRadius ?? 0.33, W = fx.width ?? w.thickness ?? 0.2, rimR = fx.rim ?? w.rimRadius ?? R * 0.66, spokes = fx.spokes ?? Math.round(w.rimBeamNumber ?? 5);
  const wb = ex.wheelbase ?? 2.7, tf = fx.track ?? ex.trackFront ?? 1.6, tr = fx.track ?? ex.trackRear ?? tf;
  for (const [x, t] of [[wb / 2, tf], [-wb / 2, tr]] as [number, number][]) for (const s of [-1, 1]) {
    let wh: THREE.Object3D;
    if (name === "teslamodel3" && teslaWheel) { wh = teslaWheel.clone(true); if (s < 0) wh.scale.z = -1; wh.traverse((q) => { q.castShadow = q.receiveShadow = true; q.userData.noInk = true; }); }
    else wh = wheel(R, W, rimR, spokes, s);
    wh.position.set(x, R, (s * t) / 2); out.add(wh);
  }
  if (!fx.cabin) cabin(out, fx.seat);
  if (opts.driver) { const d = cardDriver(opts.driver.who, opts.driver.face ?? "content"); d.position.set(fx.seat[0] + 0.02, fx.seat[1] + 0.6, -fx.seat[2]); out.add(d); out.userData.realDriver = d; }
  if (opts.snow && src.snow) out.add(snowMesh(src.snow, opts.snow));
  const b = new THREE.Box3().setFromObject(body);
  out.userData.len = b.max.x - b.min.x; out.userData.roofTop = b.max.y; out.userData.front = b.max.x; out.userData.rear = b.min.x;
  return out;
}
