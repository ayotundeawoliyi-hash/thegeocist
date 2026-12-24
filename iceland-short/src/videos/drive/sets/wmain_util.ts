// Shared helpers for Main Street (sets/wmain*.ts): seeded random, cached materials, world-UV boxes, kit materials,
// static merging, extruded 3D lettering (helvetiker / optimer typefaces, MIT-style licence, copied to public/winter/fonts).
import * as THREE from "three";
import { staticFile } from "remotion";
import { FontLoader, Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { phMat } from "./winterTown";
import { phPart } from "./phProps";

const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
const fonts = new Map<string, Font>();
for (const f of ["helvetiker_bold", "optimer_bold"]) PRE.push(fetch(staticFile(`winter/fonts/${f}.typeface.json`)).then((r) => r.json()).then((j) => { fonts.set(f, new FontLoader().parse(j)); }).catch(() => undefined));

/** Sidewalk top (the lead's layout): buildings, kerbs and furniture stand on it. */
export const SW_Y = 0.12;

export function rnd(seed: number) { let s = (Math.abs(Math.floor(seed * 7919)) % 233279) + 1; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
export const pickR = <T,>(r: () => number, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];

const mats = new Map<string, THREE.Material>();
export function cm<T extends THREE.Material>(key: string, f: () => T): T { let m = mats.get(key) as T | undefined; if (!m) { m = f(); m.userData.noInk = true; mats.set(key, m); } return m; }
/** the cached material for a key, if it was built (never builds) */
export const peekCm = (key: string) => mats.get(key);
export const paint = (c: string, rough = 0.55) => cm("p" + c + rough, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough, envMapIntensity: 0.7 }));
export const steel = (c = "#6c7178", rough = 0.38) => cm("st" + c + rough, () => new THREE.MeshStandardMaterial({ color: c, metalness: 0.8, roughness: rough }));
export const brass = () => cm("brass", () => new THREE.MeshStandardMaterial({ color: "#c9a45a", metalness: 1, roughness: 0.28 }));
export const chrome = () => cm("chrome", () => new THREE.MeshStandardMaterial({ color: "#e4e8ec", metalness: 1, roughness: 0.12 }));
const snowTex = new Map<string, THREE.Texture>();
for (const f of ["snow_02.jpg", "snow_02_n.jpg"]) PRE.push(new THREE.TextureLoader().loadAsync(staticFile("winter/" + f)).then((t) => { snowTex.set(f, t); }).catch(() => undefined));
/** Fresh snow (the lead's photo snow, 1.5 m per repeat on world-UV geometry). */
export const snowMat = (tint = "#ffffff") => cm("snow" + tint, () => { const mk = (f: string, srgb: boolean) => { const b = snowTex.get(f); if (!b) return null; const t = b.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };
  const m = new THREE.MeshStandardMaterial({ map: mk("snow_02.jpg", true), normalMap: mk("snow_02_n.jpg", false), color: tint, roughness: 0.8, envMapIntensity: 0.55 }); m.normalScale.set(0.7, 0.7); return m; });
export const glow = (c: string, k = 2) => cm("gl" + c + k, () => new THREE.MeshStandardMaterial({ color: "#000", emissive: new THREE.Color(c), emissiveIntensity: k, roughness: 0.5 }));
/** Storefront / window glass: clear, reflects the sky, interior shows through. */
export const glassMat = (tint = "#c9d6de", op = 0.18) => cm("glass" + tint + op, () => new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.02, metalness: 0, transparent: true, opacity: op, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, side: THREE.DoubleSide }));

/** Box with UVs in units of `tile` metres (so a texture repeat of 1 keeps the same scale on every face). */
export function wboxT(w: number, h: number, d: number, tile = 1) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv as THREE.BufferAttribute;
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, (uv.getX(i) * dims[f][0]) / tile, (uv.getY(i) * dims[f][1]) / tile); }
  return g;
}
/** World-UV plane (w x h metres, `tile` metres per repeat). */
export function wplaneT(w: number, h: number, tile = 1, sx = 1, sy = 1) { const g = new THREE.PlaneGeometry(w, h, sx, sy), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile); return g; }
export function addMesh(p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; o.userData.noInk = true; p.add(o); return o;
}
/** Box by its centre. */
export const bx = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, cast = true) => addMesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, cast);
/** Box standing on y, UVs in metres/tile. */
export const wb = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, tile = 1, cast = true) => addMesh(p, wboxT(w, h, d, tile), m, x, y + h / 2, z, cast);
export const cy = (p: THREE.Object3D, rt: number, rb: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 16) => addMesh(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

/** Material of a loaded Poly Haven kit, by (partial) material name; cloned + tinted when tint is given. */
const kitMats = new Map<string, THREE.Material>();
export function kitMat(kit: string, part: string, name: string, tint?: string) {
  const k = kit + part + name + (tint ?? ""); let m = kitMats.get(k); if (m) return m;
  const tmp = new THREE.Group(); phPart(tmp, kit, part, 0, 0, 0); let found: THREE.Material | null = null;
  tmp.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh) return; for (const mt of (Array.isArray(me.material) ? me.material : [me.material])) if (mt.name.includes(name)) found = mt; });
  m = found ?? new THREE.MeshStandardMaterial({ color: "#8a6a55" });
  if (tint) { m = m.clone(); (m as THREE.MeshStandardMaterial).color.set(tint); }
  m.userData.noInk = true; kitMats.set(k, m); return m;
}

/** Collapse a static group into one mesh per material (drops extra attributes so geometries merge). */
export function mergeStatic(G: THREE.Object3D, cast = true) {
  G.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(G.matrixWorld).invert(), by = new Map<THREE.Material, THREE.BufferGeometry[]>(), keep: THREE.Object3D[] = [];
  G.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible) return; if (Array.isArray(m.material) || o.userData.keep) { keep.push(o); return; }
    let g = m.geometry.clone(); if (g.index) g = g.toNonIndexed(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    const a = by.get(m.material) ?? []; a.push(g); by.set(m.material, a); });
  const out = new THREE.Group(); out.name = G.name; out.userData = { ...G.userData };
  for (const [mat, list] of by) { const merged = mergeGeometries(list); if (!merged) continue; merged.computeBoundingSphere(); const o = new THREE.Mesh(merged, mat); o.castShadow = cast && !(mat as THREE.Material).transparent; o.receiveShadow = true; o.userData.noInk = true; o.renderOrder = (mat as THREE.Material).transparent ? 2 : 0; out.add(o); }
  for (const o of keep) { o.updateMatrixWorld(true); const w = o.matrixWorld.clone(); o.parent?.remove(o); const l = new THREE.Matrix4().multiplyMatrices(inv, w); l.decompose(o.position, o.quaternion, o.scale); out.add(o); }
  return out;
}

/** Extruded 3D lettering, centred on x, baseline at y = 0, front face at z = depth. */
export function text3d(str: string, size: number, depth: number, font: "helvetiker_bold" | "optimer_bold" = "helvetiker_bold", maxW = 0) {
  const f = fonts.get(font); if (!f) return new THREE.BufferGeometry();
  const g = new TextGeometry(str, { font: f, size, depth, curveSegments: 4, bevelEnabled: true, bevelThickness: depth * 0.25, bevelSize: size * 0.018, bevelSegments: 1 });
  g.computeBoundingBox(); const b = g.boundingBox!; let s = 1; if (maxW > 0 && b.max.x - b.min.x > maxW) s = maxW / (b.max.x - b.min.x);
  g.translate(-(b.min.x + b.max.x) / 2, 0, 0); if (s !== 1) g.scale(s, s, 1); return g;
}

/** Detail objects shown only near the camera (interiors, room dressing): wmain's update toggles them by distance. */
export const DETAIL: { o: THREE.Object3D; r: number; far?: boolean; p?: THREE.Vector3 }[] = [];
export function detail(o: THREE.Object3D, r: number) { DETAIL.push({ o, r }); return o; }
/** The opposite: shown only beyond r (a cheap stand-in for a detailed model that detail() hides at that distance). */
export function detailFar(o: THREE.Object3D, r: number) { DETAIL.push({ o, r, far: true }); return o; }
export function updateDetail(cam: THREE.Vector3) { for (const d of DETAIL) { if (!d.p) { d.p = new THREE.Vector3(); d.o.updateWorldMatrix(true, false); d.o.getWorldPosition(d.p); } const near = d.p.distanceToSquared(cam) < d.r * d.r; d.o.visible = d.far ? !near : near; } }

/** Canvas texture with a cache (key must be unique per drawing). */
const ctexCache = new Map<string, THREE.CanvasTexture>();
export function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  let t = ctexCache.get(key); if (t) return t;
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  t = new THREE.CanvasTexture(cv); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; ctexCache.set(key, t); return t;
}
export const FONT = 'Inter, "DejaVu Sans", Arial, sans-serif';

/** Weathering decals: grime streaks running down from a sill, and the salt/damp band at the foot of a wall. */
export const streakMat = () => cm("streak", () => { const t = canvasTex("streak", 128, 256, (g) => { g.clearRect(0, 0, 128, 256); let s = 7; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 26; i++) { const x = 6 + r() * 116, w = 1 + r() * 5, L = 60 + r() * 190, gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, `rgba(30,26,22,${0.35 + r() * 0.3})`); gr.addColorStop(1, "rgba(30,26,22,0)"); g.fillStyle = gr; g.fillRect(x, 0, w, L); }
    const top = g.createLinearGradient(0, 0, 0, 40); top.addColorStop(0, "rgba(25,22,20,0.45)"); top.addColorStop(1, "rgba(25,22,20,0)"); g.fillStyle = top; g.fillRect(0, 0, 128, 40); });
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }); });
export const saltMat = () => cm("saltband", () => { const t = canvasTex("saltband", 1024, 128, (g) => { g.clearRect(0, 0, 1024, 128); let s = 3; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const d = g.createLinearGradient(0, 128, 0, 30); d.addColorStop(0, "rgba(40,34,30,0.55)"); d.addColorStop(1, "rgba(40,34,30,0)"); g.fillStyle = d; g.fillRect(0, 0, 1024, 128);
    for (let x = 0; x < 1024; x += 2) { const y = 58 + Math.sin(x * 0.02) * 10 + Math.sin(x * 0.11) * 4 + r() * 4; g.fillStyle = `rgba(238,236,228,${0.35 + r() * 0.4})`; g.fillRect(x, y, 2, 3 + r() * 5); if (r() < 0.25) { g.fillRect(x, y + 6 + r() * 30, 1.5, 1.5); } } });
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }); });
/** Painted joinery with worn, chipped edges (the chips show the dark wood under the paint). */
export const chipped = (c: string) => cm("chip" + c, () => { const t = canvasTex("chips", 256, 256, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 256); let s = 11; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 160; i++) { const x = r() * 256, y = r() * 256, rr = 0.6 + Math.pow(r(), 3) * 5; g.fillStyle = r() < 0.6 ? "rgba(92,70,52,0.9)" : "rgba(200,196,188,0.8)"; g.beginPath(); g.ellipse(x, y, rr * (1 + r()), rr, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * 256, r() * 256, 2, 2); } });
  return new THREE.MeshStandardMaterial({ map: t, color: c, roughness: 0.5, envMapIntensity: 0.7 }); });
