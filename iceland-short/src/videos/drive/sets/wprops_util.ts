// Shared helpers for the hero props (sets/wprops*.ts): canvases, data textures, normal maps from height fields,
// rounded-rectangle shapes, tileable value noise and a few cached PBR materials (chrome, brass, rubber, plastic).
import * as THREE from "three";

export const cnv = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
export const ctx2 = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!;
/** canvas -> texture. srgb = colour data; otherwise linear data (normal, roughness, masks) */
export function canTex(c: HTMLCanvasElement, srgb = true, wrap = false) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}
export const rnd = (seed: number) => { let s = (Math.floor(seed * 9301 + 49297) % 233280) || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

/** tileable value-noise fbm on a w x h grid (period = grid), values ~0..1 */
export function fbm(w: number, h: number, seed: number, oct = 5, base = 8) {
  const out = new Float32Array(w * h), r = rnd(seed);
  let amp = 0.5, tot = 0;
  for (let o = 0; o < oct; o++) {
    const n = base << o, lat = new Float32Array(n * n); for (let i = 0; i < n * n; i++) lat[i] = r();
    for (let y = 0; y < h; y++) { const fy = (y / h) * n, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < w; x++) { const fx = (x / w) * n, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
        const a = lat[(y0 % n) * n + (x0 % n)], b = lat[(y0 % n) * n + ((x0 + 1) % n)], c = lat[((y0 + 1) % n) * n + (x0 % n)], d = lat[((y0 + 1) % n) * n + ((x0 + 1) % n)];
        out[y * w + x] += amp * ((a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy); } }
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
/** height field (0..1, row-major, y down) -> tangent-space normal map canvas (OpenGL convention) */
export function normalCanvas(hf: Float32Array, w: number, h: number, strength: number, wrap = false) {
  const c = cnv(w, h), g = ctx2(c), img = g.createImageData(w, h), d = img.data;
  const at = (x: number, y: number) => { if (wrap) { x = (x + w) % w; y = (y + h) % h; } else { x = Math.min(w - 1, Math.max(0, x)); y = Math.min(h - 1, Math.max(0, y)); } return hf[y * w + x]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    // canvas y is down, OpenGL normal maps have +y up: a height rising downward means the normal tilts +y
    let nx = -dx, ny = dy, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const o = (y * w + x) * 4; d[o] = (nx * 0.5 + 0.5) * 255; d[o + 1] = (ny * 0.5 + 0.5) * 255; d[o + 2] = (nz * 0.5 + 0.5) * 255; d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
/** read a canvas' channel (0 = r) as a 0..1 float field */
export function field(c: HTMLCanvasElement, ch = 0) { const g = ctx2(c), d = g.getImageData(0, 0, c.width, c.height).data, o = new Float32Array(c.width * c.height); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + ch] / 255; return o; }
/** canvas from a float field painted as grey */
export function greyCanvas(f: Float32Array, w: number, h: number) { const c = cnv(w, h), g = ctx2(c), img = g.createImageData(w, h); for (let i = 0; i < f.length; i++) { const v = Math.max(0, Math.min(255, f[i] * 255)); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; } g.putImageData(img, 0, 0); return c; }

export function rrShape(w: number, h: number, r: number, cx = 0, cy = 0) {
  const s = new THREE.Shape(), x = cx - w / 2, y = cy - h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
/** rounded rect path on a 2D canvas */
export function rrPath(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
/** Rounded, bevelled slab: footprint w x h (x, y), thickness d (z, centred), corner radius r, bevel b. UVs 0..1 over the footprint. */
export function slab(w: number, h: number, d: number, r: number, b: number, seg = 8) {
  const g = new THREE.ExtrudeGeometry(rrShape(w - 2 * b, h - 2 * b, Math.max(1e-5, r - b)), { depth: Math.max(1e-6, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: seg });
  g.translate(0, 0, -(d - 2 * b) / 2);
  const p = g.attributes.position, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
  // split the lid group into back (first half, z-) and front (second half, z+): groups 0 = back, 1 = sides, 2 = front
  const lid = g.groups[0], side = g.groups[1], half = lid.count / 2;
  g.clearGroups(); g.addGroup(lid.start, half, 0); g.addGroup(lid.start + half, half, 2); g.addGroup(side.start, side.count, 1);
  g.computeVertexNormals(); return g;
}
const mc = new Map<string, THREE.Material>();
const cached = <T extends THREE.Material>(k: string, f: () => T) => { let m = mc.get(k) as T | undefined; if (!m) { m = f(); m.userData.noInk = true; mc.set(k, m); } return m; };
let _brushN: THREE.Texture | null = null;
/** brushed-metal anisotropic-looking normal map (fine streaks) */
export function brushedNormal() {
  if (_brushN) return _brushN; const W = 256, f = new Float32Array(W * W), r = rnd(5);
  for (let y = 0; y < W; y++) { let v = r(); for (let x = 0; x < W; x++) { v = v * 0.96 + r() * 0.04; f[y * W + x] = v * 0.6 + r() * 0.05; } }
  _brushN = canTex(normalCanvas(f, W, W, 2.2, true), false, true); return _brushN;
}
let _stip: THREE.Texture | null = null;
/** rubber / textured plastic stipple normal map */
export function stippleNormal() {
  if (_stip) return _stip; const W = 256; const f = fbm(W, W, 11, 3, 32); _stip = canTex(normalCanvas(f, W, W, 6, true), false, true); return _stip;
}
export const chrome = () => cached("chrome", () => new THREE.MeshStandardMaterial({ color: "#dfe5ec", metalness: 1, roughness: 0.24, envMapIntensity: 1.1, normalMap: brushedNormal(), normalScale: new THREE.Vector2(0.15, 0.15) }));
export const brass = () => cached("brass", () => new THREE.MeshStandardMaterial({ color: "#c9a25a", metalness: 1, roughness: 0.3, envMapIntensity: 1.2, normalMap: brushedNormal(), normalScale: new THREE.Vector2(0.2, 0.2) }));
export const steel = (c = "#9aa0a6", rough = 0.42) => cached("steel" + c + rough, () => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: rough, envMapIntensity: 1.0, normalMap: brushedNormal(), normalScale: new THREE.Vector2(0.3, 0.3) }));
export const rubber = (c = "#1d1f22") => cached("rubber" + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0, normalMap: stippleNormal(), normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: 0.5 }));
export const plastic = (c: string, rough = 0.38) => cached("plas" + c + rough, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.4, envMapIntensity: 0.8 }));
export const paintM = (c: string, rough = 0.5) => cached("paint" + c + rough, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0.1, envMapIntensity: 0.7 }));
/** mark every mesh: shadows on, no toon ink */
export function finish(o: THREE.Object3D, cast = true) { o.userData.noInk = true; o.traverse((c) => { c.userData.noInk = true; const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; }
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], p?: THREE.Object3D, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.noInk = true; p?.add(o); return o; };
export const FONT = 'Inter, "DejaVu Sans", Arial, sans-serif';
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
