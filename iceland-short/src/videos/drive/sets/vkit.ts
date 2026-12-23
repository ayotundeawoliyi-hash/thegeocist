// small shared helpers for the vodka short
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Mood, kitUV, surface } from "./geokit";
export { PRESETS, bake, kit, needKit } from "./geokit";
export type { Mood } from "./geokit";
export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let _g: THREE.Texture | null = null;
export const glowTex = () => (_g ??= canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.3, "rgba(255,255,255,0.38)"); r.addColorStop(0.65, "rgba(255,255,255,0.08)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));

export type V3 = [number, number, number];
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const rnd = (seed: number) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
export const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.84, ...o }); m.userData.noInk = true; return m.transparent && !m.map ? m : surface(m); };
export const flat = (color: string, o: THREE.MeshBasicMaterialParameters = {}) => { const m = new THREE.MeshBasicMaterial({ color, fog: false, ...o }); m.userData.noInk = true; return m; };
export const add = (P: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], sh = true) => { if (m.userData?.kit) kitUV(g, m.userData.kit); const o = new THREE.Mesh(g, m); o.position.set(...p); o.castShadow = o.receiveShadow = sh; o.userData.noInk = true; P.add(o); return o; };
export const box = (P: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, p: V3, sh = true) => { const q = Math.min(w, h, d), r = Math.min(0.022, q * 0.28); return add(P, q > 0.018 && Math.max(w, h, d) < 12 ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d), m, p, sh); };
export const glow = (P: THREE.Object3D, p: V3, s: number, c: string, op: number) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, opacity: op * 0.74, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.position.set(...p); o.scale.setScalar(s); o.renderOrder = 4; o.userData.noInk = true; P.add(o); return o; };
export const lathe = (pts: [number, number][], n = 28, smooth = 36) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(smooth), n);
export const tubeG = (pts: V3[], r: number, seg = 40, rs = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, rs);
/** light mood for a set, applied every frame while it shows; also hides the shared daytime clouds and dome */
export const mood = (root: THREE.Object3D, m: Mood) => {
  /* the world's own scene, which holds the lights: once mounted it sits inside the canvas scene, so stop at the group with the sky light */ let o: THREE.Object3D = root; while (o.parent && !o.children.some((c) => (c as THREE.HemisphereLight).isHemisphereLight)) o = o.parent; const sc = o as THREE.Scene; root.userData.vset = true;
  const mine = (g: THREE.Object3D) => { let y = false; g.traverse((q) => { if (q.userData.vset || q.userData.vroot) y = true; }); return y; };
  for (const g of sc.children) if (((g as THREE.Group).isGroup || ((g as THREE.Mesh).isMesh && ((g as THREE.Mesh).material as THREE.ShaderMaterial).isShaderMaterial)) && g.visible && !(g.userData.keep ??= g.name.startsWith("set:") || mine(g))) g.visible = false; /* the sets themselves are switched by the World */
  sc.fog = new THREE.Fog(m.fog, m.fn, m.ff); (sc as unknown as { environmentIntensity: number }).environmentIntensity = m.env;
  for (const g of sc.children) { const h = g as THREE.HemisphereLight, d = g as THREE.DirectionalLight; if (h.isHemisphereLight) { h.color.set(m.sky); h.groundColor.set(m.ground); h.intensity = m.hemi; } if (d.isDirectionalLight) { d.color.set(m.key); d.intensity = m.keyI; if (d.shadow) { d.shadow.radius = 4; d.shadow.bias = -0.0004; } } }
};
export const cl = (x: number) => Math.min(1, Math.max(0, x)), ss = (a: number, b: number, x: number) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
/** a thrown or dropped thing: falls from h metres above to 0, landing at t1, with one small bounce */
export const drop = (t: number, t1: number, h: number, d = 0.34) => { const u = (t - (t1 - d)) / d; if (u < 0) return 99; if (u < 1) return h * (1 - u * u); const v = (t - t1) / 0.22; return v < 1 ? h * 0.09 * 4 * v * (1 - v) : 0; };

/** zero-area triangles give zero-length normals, which turn into NaN light and a white block once the glow blurs them */
export const clean = (root: THREE.Object3D) => root.traverse((q) => { const g = (q as THREE.Mesh).geometry, n = g?.attributes?.normal as THREE.BufferAttribute | undefined; if (!n || g.userData.clean) return; g.userData.clean = true; for (let i = 0; i < n.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); if (!(l > 1e-3)) n.setXYZ(i, 0, 1, 0); } });
/** a hose hanging between two points under its own weight */
export const hang = (a: THREE.Vector3, b: THREE.Vector3, sag: number, n = 7, sway = 0, ph = 0) => Array.from({ length: n }, (_, i) => { const u = i / n, k = 4 * u * (1 - u), p = a.clone().lerp(b, u); p.y -= sag * k; p.z += Math.sin(u * 5 + ph) * sway * k; return p; });
