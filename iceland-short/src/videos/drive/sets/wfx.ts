// wfx: small props + atmosphere for the winter short (owner: fx agent).
//
// Every animated thing here is a pure function of the absolute time t (seconds), because Remotion renders frames in any
// order: call update(t) (and pass the camera where asked) from your SetModule.update every frame. Nothing integrates
// state between frames. Positions are in the parent's space of each returned object (put them under your set root).
//
// ATMOSPHERE (each is an object with .obj to add to your set and update(t, cam?))
//   new SnowFall({count, box, size, fall, wind, sway, opacity})      falling / drifting flakes in a box around the camera
//   new Vapour(opts) | breath(mouth, opts) | exhaust(pipe, dir, opts) | steam(origin, opts) | mist(origin, dir, times)
//        | powder(origin, times)                                    soft billboard particles (cold breath, exhaust, steam...)
//   new SnowShelf({edge, yaw, pitch, w, depth, thick, groundY, start}) a slab of roof snow that slides, tips and smashes (shot 4)
//   new Icicles({edge, yaw, width, count, len, groundY, breakAt, stagger}) icicles that shear off and shatter (shot 4)
//   new BirdFlock({a, b, sag, count, burstAt, away})                small 3D sparrows perched on a wire that burst off (shot 4)
//   windSway(root, {amp, height, freq, flutter, dir})               vertex sway for vegetation (shadows sway too)
//   new FrostCrawl({start, dur, flake, landAt})                     camera-attached frost that grows over the lens (shot 31)
//   frostTexture()                                                  the same frost (RGBA: crystals, crystal time, haze time)
// PROPS (each returns a THREE.Group with extra methods; userData.grip = where a hand holds it, in the prop's space)
//   flashlight()       police flashlight, lens at +z: setOn(b), aim via the group, real SpotLight with shadow + volumetric cone
//   coffeeCup({kind:"paper"|"mug", steam})                          lid / coffee surface + rising steam: update(t, cam)
//   banknote({seed, curl}) | cashFan(n, spread) | cashStack(n)      fictional NORTHWIND FROST BANK twenty
//   invoiceSlip()      RON'S GARAGE invoice, AIR CHECK $20
//   evidenceBag({w, h}) clear zip bag with EVIDENCE label; add the object to bag.userData.contents
//   bikePump()         Poly Haven floor pump with setFrost(k) 0..1 (hoarfrost shell + icicles at k > 0.6)
//   sprayBottle({spray: times}) trigger bottle of soapy water (trigger squeeze + mist): update(t, cam)
//   soapFoam({w, h, curve, at})  foam, wet sheen and running drips on a surface (local XY plane, normal +z): update(t)
//   metalDetector()    Poly Haven detector, coil at -z: setAlert(k) LED + buzz shake: update(t)
//   valveSeal()        valve stem + cap + SEALED tape flag: setWrap(k)
//   visorPhotos({pinAt, visor})  tire photos, hooded-figure sketch, Ron's photo, red string, pin stab: update(t)
//   thoughtBubble()    cartoon cloud with a pancake-flat tire: set(rise, pop), update(t, cam) to face the camera
//   snowHatPile({headY, hatR}) snow piling on a hat up to a full snowman: set(k), burst(u)
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { staticFile } from "remotion";

type V3 = [number, number, number];
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
const models = new Map<string, THREE.Group>(), imgs = new Map<string, HTMLImageElement>();
function needModel(path: string) {
  PRE.push(new GLTFLoader().loadAsync(staticFile(path + "/model.gltf")).then((g) => {
    g.scene.traverse((o) => { const m = o as THREE.Mesh; o.userData.noInk = true; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true;
      const mt = m.material as THREE.MeshStandardMaterial; if (mt.map) mt.map.anisotropy = 8; mt.userData.noInk = true; });
    models.set(path, g.scene);
  }).catch((e) => console.warn("wfx model missing", path, String(e))));
}
function needImg(path: string) {
  PRE.push(new THREE.ImageLoader().loadAsync(staticFile(path)).then((im) => { imgs.set(path, im); }).catch((e) => console.warn("wfx image missing", path, String(e))));
}
needModel("winter/tire_pump"); needModel("winter/m/metal_detector");
needImg("winter/cast/ron.png"); needImg("winter/snow_02.jpg"); needImg("winter/snow_02_n.jpg");

// ---------------------------------------------------------------- small utilities
const cl = (x: number) => Math.min(1, Math.max(0, x));
const sst = (a: number, b: number, x: number) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const v3 = (a: V3 | THREE.Vector3) => (a instanceof THREE.Vector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]));
/** deterministic hash of integers -> [0, 1) */
const hash = (a: number, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16; return ((h >>> 0) % 1000003) / 1000003; };
function rng(seed: number) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
/** value noise 3D in [0, 1] and fbm */
function vnoise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const h = (i: number, j: number, k: number) => hash(xi + i, yi + j, zi + k);
  const a = lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), b = lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v);
  return lerp(a, b, w);
}
const fbm = (x: number, y: number, z: number, oct = 4) => { let a = 0, f = 1, s = 0.5, n = 0; for (let i = 0; i < oct; i++) { a += s * vnoise(x * f, y * f, z * f); n += s; f *= 2.03; s *= 0.5; } return a / n; };

const texCache = new Map<string, THREE.Texture>();
/** cached canvas texture */
function ctx2(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, srgb = true) {
  let t = texCache.get(key); if (t) return t;
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, w, h);
  t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; texCache.set(key, t); return t;
}
/** a texture from a loaded image (snow photo) */
function imgTex(path: string, rx = 1, ry = 1, srgb = true) {
  const key = path + rx + ry; let t = texCache.get(key); if (t) return t;
  const im = imgs.get(path); t = im ? new THREE.Texture(im) : new THREE.Texture(); t.needsUpdate = !!im; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; texCache.set(key, t); return t;
}
const std = (p: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial(p); m.userData.noInk = true; return m; };
const phys = (p: THREE.MeshPhysicalMaterialParameters) => { const m = new THREE.MeshPhysicalMaterial(p); m.userData.noInk = true; return m; };
function mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], parent?: THREE.Object3D, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; m.userData.noInk = true; parent?.add(m); return m;
}
/** lathe around +z (profile: [radius, z] from back to front) */
function latheZ(pts: [number, number][], seg = 48) { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(Math.max(r, 1e-5), z)), seg); g.rotateX(Math.PI / 2); return g; }
/** lathe around +y */
const latheY = (pts: [number, number][], seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-5), y)), seg);
const FONT = 'Inter, "DejaVu Sans", Arial, sans-serif', HAND = '"Comic Sans MS", "Segoe Print", "DejaVu Sans", cursive';
function fitText(g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, maxW: number, weight = "900", fam = FONT) {
  let p = px; g.font = `${weight} ${p}px ${fam}`; while (p > 6 && g.measureText(s).width > maxW) { p *= 0.95; g.font = `${weight} ${p}px ${fam}`; } g.fillText(s, x, y); return p;
}
/** snow material from the snow photo (CC0) */
let _snowM: THREE.MeshStandardMaterial | null = null;
export function snowMat() {
  if (_snowM) return _snowM;
  _snowM = std({ map: imgTex("winter/snow_02.jpg", 1.5, 1.5), normalMap: imgTex("winter/snow_02_n.jpg", 1.5, 1.5, false), color: "#f3f7fd", roughness: 0.86, envMapIntensity: 0.8 });
  _snowM.normalScale.set(0.8, 0.8); return _snowM;
}
/** lumpy snow blob geometry (icosphere pushed by fbm), flattened bottom optional */
function snowLump(r: number, seed: number, detail = 3, flat = 0.0, rough = 0.18) {
  const g0 = new THREE.IcosahedronGeometry(r, detail); g0.deleteAttribute("normal"); g0.deleteAttribute("uv"); const g = mergeVertices(g0), p = g.attributes.position, v = new THREE.Vector3(), uv: number[] = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const k = 1 + rough * (fbm(n.x * 2.2 + seed, n.y * 2.2, n.z * 2.2 - seed, 4) - 0.5) * 2; v.multiplyScalar(k);
    if (flat > 0 && v.y < -r * (1 - flat)) v.y = -r * (1 - flat); p.setXYZ(i, v.x, v.y, v.z); uv.push(0.5 + Math.atan2(n.z, n.x) / 6.283, 0.5 + Math.asin(Math.max(-1, Math.min(1, n.y))) / 3.1416); }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- soft particle textures
/** 2x2 atlas of soft, lumpy puffs (R = density shading, A = alpha) */
function puffAtlas() {
  return ctx2("wfx_puff", 512, 512, (g) => {
    const id = g.createImageData(512, 512), d = id.data;
    for (let q = 0; q < 4; q++) { const ox = (q % 2) * 256, oy = Math.floor(q / 2) * 256;
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
        const u = (x - 128) / 128, v = (y - 128) / 128, r = Math.sqrt(u * u + v * v);
        const n = fbm(u * 2.4 + q * 7.1, v * 2.4 - q * 3.3, q * 1.7, 5), n2 = fbm(u * 6 + q, v * 6 - q, 3.3, 3);
        let a = cl(1 - r * (1.05 + 0.55 * (n - 0.5) * 2)); a = a * a * (3 - 2 * a) * (0.55 + 0.75 * n) * (0.85 + 0.3 * n2); a = cl(a);
        const o = ((oy + y) * 512 + ox + x) * 4; const sh = cl(0.55 + 0.6 * (n - 0.5) - v * 0.25);
        d[o] = d[o + 1] = d[o + 2] = Math.round(255 * sh); d[o + 3] = Math.round(255 * a);
      } }
    g.putImageData(id, 0, 0);
  }, false);
}

// ---------------------------------------------------------------- Vapour (billboard puffs)
export type VapourOpts = {
  /** particles alive at once per stream (continuous), or per burst */
  count: number; life: number;
  origin: V3 | THREE.Vector3 | ((t: number) => THREE.Vector3);
  dir?: V3 | ((t: number) => THREE.Vector3);
  speed: number; spread: number; drag: number; rise: number;
  wind?: V3; size: [number, number]; alpha: number; color?: THREE.ColorRepresentation; shade?: THREE.ColorRepresentation;
  swirl?: number; grav?: number;
  /** 0..1 emission strength at emission time (breathing rhythm, engine idle), default 1 */
  env?: (tE: number) => number;
  /** burst mode: emission times (count particles each) */
  bursts?: number[]; burstSpread?: number;
  start?: number; stop?: number; seed?: number;
  /** puff growth curve exponent (0.5 = fast early growth) */
  grow?: number; fadeIn?: number;
};
const VP_VS = `attribute vec3 iPos; attribute float iSize; attribute float iAlpha; attribute float iRot; attribute float iSeed;
varying vec2 vUv; varying float vA; varying float vSeed;
#include <fog_pars_vertex>
void main(){ vec4 mvPosition = modelViewMatrix * vec4(iPos, 1.0); float c = cos(iRot), s = sin(iRot);
  vec2 p = mat2(c, s, -s, c) * position.xy; mvPosition.xy += p * iSize;
  vUv = uv; vSeed = iSeed; vA = iAlpha * smoothstep(0.04, 0.3, -mvPosition.z);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const VP_FS = `uniform sampler2D uTex; uniform vec3 uColor; uniform vec3 uShade; uniform float uOpacity;
varying vec2 vUv; varying float vA; varying float vSeed;
#include <fog_pars_fragment>
void main(){ float q = floor(vSeed * 4.0); vec2 o = vec2(mod(q, 2.0), floor(q / 2.0)) * 0.5;
  vec4 t = texture2D(uTex, o + vUv * 0.5); float a = t.a * vA * uOpacity; if (a < 0.003) discard;
  vec3 col = mix(uShade, uColor, clamp(t.r * 1.1 + (vUv.y - 0.5) * 0.35, 0.0, 1.0));
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
export class Vapour {
  obj: THREE.Mesh; o: VapourOpts; n: number; mat: THREE.ShaderMaterial;
  private a: { pos: Float32Array; size: Float32Array; alpha: Float32Array; rot: Float32Array; seed: Float32Array };
  private geo: THREE.InstancedBufferGeometry; private order: number[] = [];
  constructor(o: VapourOpts) {
    this.o = o; this.n = o.bursts ? o.count * o.bursts.length : o.count;
    const base = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index; geo.setAttribute("position", base.attributes.position); geo.setAttribute("uv", base.attributes.uv);
    const n = this.n; this.a = { pos: new Float32Array(n * 3), size: new Float32Array(n), alpha: new Float32Array(n), rot: new Float32Array(n), seed: new Float32Array(n) };
    geo.setAttribute("iPos", new THREE.InstancedBufferAttribute(this.a.pos, 3)); geo.setAttribute("iSize", new THREE.InstancedBufferAttribute(this.a.size, 1));
    geo.setAttribute("iAlpha", new THREE.InstancedBufferAttribute(this.a.alpha, 1)); geo.setAttribute("iRot", new THREE.InstancedBufferAttribute(this.a.rot, 1));
    geo.setAttribute("iSeed", new THREE.InstancedBufferAttribute(this.a.seed, 1)); geo.instanceCount = n; this.geo = geo;
    const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTex: { value: null }, uColor: { value: new THREE.Color(o.color ?? "#f4f7fb") }, uShade: { value: new THREE.Color(o.shade ?? "#aeb8c6") }, uOpacity: { value: 1 } }]);
    u.uTex.value = puffAtlas();
    this.mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VP_VS, fragmentShader: VP_FS, transparent: true, depthWrite: false, fog: true });
    this.mat.userData.noInk = true;
    this.obj = new THREE.Mesh(geo, this.mat); this.obj.frustumCulled = false; this.obj.renderOrder = 5; this.obj.userData.noInk = true; this.obj.castShadow = false;
    for (let i = 0; i < n; i++) this.order.push(i);
  }
  private org(t: number) { const O = this.o.origin; return typeof O === "function" ? O(t) : v3(O); }
  private dir(t: number) { const D = this.o.dir ?? [0, 1, 0]; return (typeof D === "function" ? D(t) : v3(D)).normalize(); }
  update(t: number, cam?: THREE.Camera) {
    const o = this.o, A = this.a, n = this.n, L = o.life, seed = o.seed ?? 1, wind = v3(o.wind ?? [0, 0, 0]);
    const tmp = new THREE.Vector3(), side = new THREE.Vector3(), up2 = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      let age: number, k: number;
      if (o.bursts) { const b = Math.floor(i / o.count), j = i % o.count; k = b; const tE0 = o.bursts[b] + hash(j, b, seed) * (o.burstSpread ?? 0.05); age = t - tE0; }
      else { const x = t / L - i / n; k = Math.floor(x); age = (x - k) * L; }
      const tE = t - age, r1 = hash(i, k, seed + 11), r2 = hash(i, k, seed + 23), r3 = hash(i, k, seed + 37), r4 = hash(i, k, seed + 41);
      let env = o.env ? o.env(tE) : 1; if ((o.start != null && tE < o.start) || (o.stop != null && tE > o.stop) || age < 0 || age > L) env = 0;
      if (env <= 0.001) { A.alpha[i] = 0; A.size[i] = 0; A.pos[i * 3] = A.pos[i * 3 + 1] = A.pos[i * 3 + 2] = 0; continue; }
      const d = this.dir(tE); side.set(d.y, -d.x, 0); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); up2.crossVectors(d, side).normalize();
      const ang = r1 * Math.PI * 2, sp = o.spread * Math.sqrt(r2);
      const v = d.clone().addScaledVector(side, Math.cos(ang) * sp).addScaledVector(up2, Math.sin(ang) * sp).multiplyScalar(o.speed * (0.75 + 0.5 * r3));
      const dk = o.drag > 0 ? (1 - Math.exp(-o.drag * age)) / o.drag : age;
      tmp.copy(this.org(tE)).addScaledVector(v, dk).addScaledVector(wind, age); tmp.y += o.rise * age - 0.5 * (o.grav ?? 0) * age * age;
      const sw = (o.swirl ?? 0) * age; tmp.x += sw * Math.sin(age * 3.1 + r1 * 6.28); tmp.z += sw * Math.cos(age * 2.7 + r2 * 6.28); tmp.y += sw * 0.3 * Math.sin(age * 4.3 + r4 * 6.28);
      const g = Math.pow(cl(age / L), o.grow ?? 0.5), s = lerp(o.size[0], o.size[1], g) * (0.7 + 0.6 * r4) * (0.6 + 0.4 * env);
      const fade = sst(0, o.fadeIn ?? 0.12, age) * Math.pow(1 - age / L, 1.6);
      A.pos[i * 3] = tmp.x; A.pos[i * 3 + 1] = tmp.y; A.pos[i * 3 + 2] = tmp.z; A.size[i] = s; A.alpha[i] = o.alpha * fade * env * (0.6 + 0.4 * r3);
      A.rot[i] = r2 * 6.28 + age * (r1 - 0.5) * 1.2; A.seed[i] = r3;
    }
    // back-to-front so the puffs blend correctly
    if (cam) {
      const cp = cam.getWorldPosition(new THREE.Vector3()); this.obj.parent?.worldToLocal(cp);
      const dist = new Float32Array(n); for (let i = 0; i < n; i++) dist[i] = (A.pos[i * 3] - cp.x) ** 2 + (A.pos[i * 3 + 1] - cp.y) ** 2 + (A.pos[i * 3 + 2] - cp.z) ** 2;
      this.order.sort((x, y) => dist[y] - dist[x]);
      const c = { pos: A.pos.slice(), size: A.size.slice(), alpha: A.alpha.slice(), rot: A.rot.slice(), seed: A.seed.slice() };
      this.order.forEach((src, dst) => { A.pos[dst * 3] = c.pos[src * 3]; A.pos[dst * 3 + 1] = c.pos[src * 3 + 1]; A.pos[dst * 3 + 2] = c.pos[src * 3 + 2]; A.size[dst] = c.size[src]; A.alpha[dst] = c.alpha[src]; A.rot[dst] = c.rot[src]; A.seed[dst] = c.seed[src]; });
      for (let i = 0; i < n; i++) this.order[i] = i;
    }
    for (const k of ["iPos", "iSize", "iAlpha", "iRot", "iSeed"]) (this.geo.attributes[k] as THREE.BufferAttribute).needsUpdate = true;
  }
  /** light the puffs for the shot: lit colour and shadow colour (e.g. warm sodium at night, cool blue in shade) */
  setLight(lit: THREE.ColorRepresentation, shade: THREE.ColorRepresentation, opacity = 1) { (this.mat.uniforms.uColor.value as THREE.Color).set(lit); (this.mat.uniforms.uShade.value as THREE.Color).set(shade); this.mat.uniforms.uOpacity.value = opacity; }
}
/** breathing rhythm: exhale for 0.9 s every `period` s (phase offset), or explicit exhale start times */
export const breathEnv = (period = 3.2, phase = 0, exhales?: number[]) => (tE: number) => {
  if (exhales) { let e = 0; for (const s of exhales) { const a = tE - s; if (a >= 0 && a < 1.0) e = Math.max(e, sst(0, 0.12, a) * (1 - sst(0.55, 1.0, a))); } return e; }
  const a = (((tE - phase) % period) + period) % period; return a < 1.0 ? sst(0, 0.12, a) * (1 - sst(0.55, 1.0, a)) : 0;
};
/** cold breath from a mouth (point or function of t) blowing along `dir` (the way the face looks) */
export const breath = (mouth: V3 | THREE.Vector3 | ((t: number) => THREE.Vector3), dir: V3 | ((t: number) => THREE.Vector3) = [0, 0, 1], o: Partial<VapourOpts> & { period?: number; phase?: number; exhales?: number[] } = {}) =>
  new Vapour({ count: 56, life: 1.7, origin: mouth, dir, speed: 0.75, spread: 0.32, drag: 2.6, rise: 0.06, size: [0.025, 0.32], alpha: 0.42, swirl: 0.05, grow: 0.45, env: breathEnv(o.period ?? 3.2, o.phase ?? 0, o.exhales), ...o });
/** exhaust vapour from a tailpipe (cold-engine condensation), idling pulse */
export const exhaust = (pipe: V3 | THREE.Vector3 | ((t: number) => THREE.Vector3), dir: V3 = [0, -0.15, -1], o: Partial<VapourOpts> = {}) =>
  new Vapour({ count: 110, life: 3.6, origin: pipe, dir, speed: 1.5, spread: 0.18, drag: 1.4, rise: 0.22, wind: [0.15, 0, 0.05], size: [0.05, 1.25], alpha: 0.3, swirl: 0.09, grow: 0.55,
    env: (tE) => 0.75 + 0.25 * Math.sin(tE * 23) * Math.sin(tE * 7.3), color: "#eef1f5", shade: "#9ea7b3", ...o });
/** thin rising steam (coffee, a warm tire) */
export const steam = (origin: V3 | THREE.Vector3 | ((t: number) => THREE.Vector3), o: Partial<VapourOpts> = {}) =>
  new Vapour({ count: 34, life: 2.4, origin, dir: [0, 1, 0], speed: 0.1, spread: 0.25, drag: 0.4, rise: 0.09, size: [0.014, 0.13], alpha: 0.26, swirl: 0.035, grow: 0.7, color: "#ffffff", shade: "#c4cbd4", ...o });
/** fine spray mist bursts (spray bottle) */
export const mist = (origin: V3 | THREE.Vector3 | ((t: number) => THREE.Vector3), dir: V3 | ((t: number) => THREE.Vector3), times: number[], o: Partial<VapourOpts> = {}) =>
  new Vapour({ count: 46, life: 0.55, origin, dir, speed: 3.2, spread: 0.2, drag: 5.5, rise: 0, grav: 0.8, size: [0.004, 0.07], alpha: 0.32, bursts: times, burstSpread: 0.12, grow: 0.5, fadeIn: 0.03, color: "#ffffff", shade: "#cfd8e2", ...o });
/** a burst of snow powder (impact, burst out of a snowman) */
export const powder = (origin: V3 | THREE.Vector3, times: number[], o: Partial<VapourOpts> = {}) =>
  new Vapour({ count: 60, life: 1.8, origin, dir: [0, 1, 0], speed: 2.4, spread: 1.4, drag: 2.8, rise: -0.05, grav: 0.25, size: [0.06, 0.9], alpha: 0.55, bursts: times, burstSpread: 0.06, grow: 0.45, fadeIn: 0.02, color: "#ffffff", shade: "#b9c6d6", ...o });

// ---------------------------------------------------------------- SnowFall
const SN_VS = `uniform vec3 uOff; uniform vec3 uBox; uniform vec3 uCam; uniform float uTime; uniform float uVH; uniform vec2 uSize; uniform float uSway;
attribute vec4 aR; varying float vA; varying float vSoft;
void main(){
  vec3 p = aR.xyz * uBox + uOff * (0.8 + 0.4 * aR.w);
  p.x += uSway * sin(uTime * (1.1 + aR.w * 1.3) + aR.x * 40.0); p.z += uSway * cos(uTime * (0.9 + aR.w) + aR.z * 33.0);
  p = mod(p - uCam + 0.5 * uBox, uBox) - 0.5 * uBox + uCam;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = -mv.z;
  float s = mix(uSize.x, uSize.y, fract(aR.w * 7.31));
  float px = s * projectionMatrix[1][1] * 0.5 * uVH / max(d, 0.01);
  float pc = clamp(px, 1.4, 44.0);
  vA = smoothstep(0.08, 0.4, d) * (1.0 - smoothstep(0.42, 0.5, length((p - uCam) / uBox)));
  vA *= min(1.0, (px * px) / (pc * pc)) * mix(1.0, 0.35, smoothstep(8.0, 44.0, px));
  vSoft = smoothstep(5.0, 30.0, px);
  gl_PointSize = pc; gl_Position = projectionMatrix * mv;
}`;
const SN_FS = `uniform vec3 uColor; uniform float uOpacity; varying float vA; varying float vSoft;
void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c) * 2.0;
  float a = mix(smoothstep(1.0, 0.35, r), smoothstep(1.0, 0.8, r) * 0.75, vSoft); a *= vA * uOpacity; if (a < 0.004) discard;
  gl_FragColor = vec4(uColor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export type SnowOpts = { count?: number; box?: V3; size?: [number, number]; fall?: number; wind?: V3 | ((t: number) => V3); sway?: number; opacity?: number; color?: THREE.ColorRepresentation; seed?: number };
export class SnowFall {
  obj: THREE.Points; o: SnowOpts; mat: THREE.ShaderMaterial;
  constructor(o: SnowOpts = {}) {
    this.o = o; const n = o.count ?? 9000, r = rng(o.seed ?? 7), aR = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) aR[i] = r();
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("aR", new THREE.BufferAttribute(aR, 4));
    const box = v3(o.box ?? [30, 16, 30]);
    this.mat = new THREE.ShaderMaterial({ vertexShader: SN_VS, fragmentShader: SN_FS, transparent: true, depthWrite: false,
      uniforms: { uOff: { value: new THREE.Vector3() }, uBox: { value: box }, uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uVH: { value: 960 },
        uSize: { value: new THREE.Vector2(...(o.size ?? [0.005, 0.014])) }, uSway: { value: o.sway ?? 0.18 }, uColor: { value: new THREE.Color(o.color ?? "#ffffff") }, uOpacity: { value: o.opacity ?? 0.9 } } });
    this.mat.userData.noInk = true;
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false; this.obj.renderOrder = 6; this.obj.userData.noInk = true;
    const sz = new THREE.Vector2();
    this.obj.onBeforeRender = (rd) => { rd.getDrawingBufferSize(sz); this.mat.uniforms.uVH.value = sz.y; };
  }
  private wind(t: number): V3 { const W = this.o.wind ?? [0.6, 0, 0.15]; return typeof W === "function" ? W(t) : [W[0] * (1 + 0.45 * Math.sin(t * 0.7) + 0.2 * Math.sin(t * 1.9 + 1)), W[1], W[2] * (1 + 0.3 * Math.sin(t * 0.5 + 2))]; }
  update(t: number, cam: THREE.Camera) {
    // the drift is the integral of wind + fall from 0 to t, summed in fixed steps (same answer for any frame order)
    const dt = 1 / 60, N = Math.floor(Math.max(0, t) / dt); let x = 0, z = 0, y = 0;
    for (let i = 0; i < N; i++) { const w = this.wind(i * dt); x += w[0] * dt; y += w[1] * dt; z += w[2] * dt; }
    const rem = Math.max(0, t) - N * dt, w = this.wind(N * dt); x += w[0] * rem; y += w[1] * rem; z += w[2] * rem;
    const U = this.mat.uniforms; (U.uOff.value as THREE.Vector3).set(x, y - (this.o.fall ?? 0.9) * t, z); U.uTime.value = t;
    const cp = cam.getWorldPosition(new THREE.Vector3()); this.obj.parent?.worldToLocal(cp); (U.uCam.value as THREE.Vector3).copy(cp);
  }
}

// ---------------------------------------------------------------- wind sway for vegetation
/** Patch the meshes under `root` (their materials are cloned for this root) so leaves and branches sway in the wind.
 *  height = how tall the plant is (m); the bend grows with the square of the height above the plant's base.
 *  Shadows sway too (custom depth material). Call update(t) every frame. */
export function windSway(root: THREE.Object3D, o: { amp?: number; height?: number; freq?: number; flutter?: number; dir?: V3; gust?: number } = {}) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), U = { uT: { value: 0 }, uAmp: { value: o.amp ?? 0.08 }, uH: { value: o.height ?? Math.max(0.3, box.max.y - box.min.y) },
    uBase: { value: box.min.y }, uF: { value: o.freq ?? 1.3 }, uFl: { value: o.flutter ?? 0.012 }, uDir: { value: v3(o.dir ?? [1, 0, 0.35]).normalize() }, uGust: { value: o.gust ?? 0.5 } };
  const patch = (sh: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `uniform float uT; uniform float uAmp; uniform float uH; uniform float uBase; uniform float uF; uniform float uFl; uniform vec3 uDir; uniform float uGust;\n` + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
    { mat4 mm = modelMatrix;
      #ifdef USE_INSTANCING
        mm = modelMatrix * instanceMatrix;
      #endif
      vec4 wp = mm * vec4(transformed, 1.0); float h = clamp((wp.y - uBase) / uH, 0.0, 1.2); float ph = dot(wp.xz, vec2(0.35, 0.27));
      float g = sin(uT * uF + ph) * 0.6 + sin(uT * uF * 2.3 + ph * 1.7) * 0.25 + uGust * (0.5 + 0.5 * sin(uT * 0.37 + ph * 0.2));
      float fl = uFl * sin(uT * 9.0 + fract(sin(dot(wp.xyz, vec3(12.9, 78.2, 37.7))) * 4375.5) * 6.28) * h;
      wp.xyz += uDir * (uAmp * h * h * g) + vec3(fl, fl * 0.6, -fl * 0.8);
      wp.y -= uAmp * 0.25 * h * h * abs(g) * h;
      transformed = (inverse(mm) * wp).xyz; }`);
  };
  const done = new Map<THREE.Material, THREE.Material>();
  root.traverse((ob) => { const m = ob as THREE.Mesh; if (!m.isMesh) return;
    const src = m.material as THREE.MeshStandardMaterial; let nm = done.get(src) as THREE.MeshStandardMaterial | undefined;
    if (!nm) { nm = src.clone(); nm.onBeforeCompile = patch; nm.customProgramCacheKey = () => "wfxsway"; done.set(src, nm); }
    m.material = nm;
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: src.map ?? null, alphaTest: src.alphaTest || (src.map && src.transparent ? 0.5 : 0) });
    dm.onBeforeCompile = patch; dm.customProgramCacheKey = () => "wfxswayd"; m.customDepthMaterial = dm; });
  return { update(t: number) { U.uT.value = t; } };
}

// ---------------------------------------------------------------- snow shelf off a roof (shot 4)
export type ShelfOpts = { edge: V3; yaw?: number; pitch?: number; w?: number; depth?: number; thick?: number; groundY?: number; start?: number; seed?: number };
/** A slab of roof snow. edge = centre of the roof's eave (where the snow leaves the roof), yaw = direction it slides
 *  off (0 = toward +z), pitch = roof slope (deg). Slides from `start`, tips over the eave, falls and smashes at groundY
 *  (chunks + powder + a pile). impactTime tells you when it lands (bury the driver then). */
export class SnowShelf {
  obj = new THREE.Group(); o: Required<ShelfOpts>; impactTime = 0; private slab: THREE.Mesh; private chunks: THREE.Mesh[] = []; private pile: THREE.Mesh;
  private puff: Vapour; private trail: Vapour; private stay: THREE.Mesh; private crack: THREE.Mesh;
  private tEdge = 0; private vEdge = 0; private tFall = 0;
  constructor(o: ShelfOpts) {
    this.o = { yaw: 0, pitch: 28, w: 2.4, depth: 1.1, thick: 0.22, groundY: 0, start: 0.2, seed: 3, ...o };
    const O = this.o, s = snowMat(), p = (O.pitch * Math.PI) / 180;
    const slope = 9.81 * (Math.sin(p) - 0.12 * Math.cos(p)); // wet-snow friction
    this.tEdge = Math.sqrt((2 * O.depth * 0.55) / slope); this.vEdge = slope * this.tEdge;
    const e = v3(O.edge), fallH = e.y - O.groundY; this.tFall = (-this.vEdge * Math.sin(p) + Math.sqrt((this.vEdge * Math.sin(p)) ** 2 + 2 * 9.81 * Math.max(0.1, fallH))) / 9.81;
    this.impactTime = O.start + this.tEdge + this.tFall;
    this.obj.position.copy(e); this.obj.rotation.y = O.yaw;
    // the slab (local: x along the eave, -z up the roof, its front lip overhangs at z = 0), drawn in roof space
    const g = new THREE.BoxGeometry(O.w, O.thick, O.depth, 40, 4, 18); const pa = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); const top = v.y > 0, n = fbm(v.x * 3 + O.seed, v.z * 3, 1, 4);
      if (top) v.y += O.thick * (0.35 * (n - 0.5) * 2) + 0.04 * Math.sin(v.x * 2.3); const fz = (v.z + O.depth / 2) / O.depth;  // 0 back .. 1 front
      if (fz > 0.92) { v.y -= (fz - 0.92) * 1.6 * (top ? 0.4 : 1.2) * O.thick; v.z += 0.05 * (n - 0.5); }
      if (Math.abs(v.x) > O.w / 2 - 0.01) v.z += 0.06 * (n - 0.5); pa.setXYZ(i, v.x, v.y, v.z); }
    g.translate(0, O.thick / 2, -O.depth / 2 + 0.06); g.computeVertexNormals();
    const roof = new THREE.Group(); roof.rotation.x = p; this.obj.add(roof);   // roof plane: +z downhill, tilted down toward the eave
    this.slab = mesh(g, s, roof); roof.userData.slab = this.slab;
    // the snow that stays up-slope (its torn face shows once the slab leaves) and the crack line
    const sg = new THREE.BoxGeometry(O.w, O.thick * 0.9, 1.6, 30, 2, 8), sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) { v.fromBufferAttribute(sp, i); if (v.y > 0) v.y += O.thick * 0.3 * (fbm(v.x * 3, v.z * 3 + 5, O.seed, 3) - 0.5) * 2; if (v.z > 0.79) v.z += 0.05 * (fbm(v.x * 6, v.y * 6, 2, 3) - 0.5) * 2; sp.setXYZ(i, v.x, v.y, v.z); }
    sg.translate(0, O.thick * 0.45, -O.depth - 0.8 + 0.06); sg.computeVertexNormals(); this.stay = mesh(sg, s, roof);
    this.crack = mesh(new THREE.PlaneGeometry(O.w, 0.03), std({ color: "#5d6a7c", roughness: 1 }), roof, 0, O.thick * 0.9, -O.depth + 0.07, false); this.crack.rotation.x = -Math.PI / 2;
    // chunks + landing pile (in eave space, at the ground under the eave)
    const r = rng(O.seed);
    for (let i = 0; i < 16; i++) { const c = mesh(snowLump(0.07 + r() * 0.16, i * 3.1 + O.seed, 2, 0.3, 0.3), s, this.obj); c.visible = false; c.userData.r = [r(), r(), r(), r()]; this.chunks.push(c); }
    const pg = snowLump(1, O.seed + 9, 4, 0.55, 0.22); pg.scale(O.w * 0.45, 0.35, O.depth * 0.6); this.pile = mesh(pg, s, this.obj); this.pile.visible = false;
    const land = (): THREE.Vector3 => this.landPoint();
    this.puff = powder(land(), [this.impactTime], { count: 70, size: [0.15, 1.6], speed: 2.6, spread: 1.6, alpha: 0.6 }); this.obj.parent; this.obj.add(this.puff.obj);
    this.trail = new Vapour({ count: 40, life: 0.9, origin: (tt) => this.slabWorld(tt), dir: [0, 1, 0], speed: 0.4, spread: 1.2, drag: 2, rise: -0.4, size: [0.04, 0.35], alpha: 0.45,
      start: O.start + this.tEdge * 0.6, stop: this.impactTime, color: "#ffffff", shade: "#c2ccd8" });
    this.obj.add(this.trail.obj);
  }
  /** landing point in the shelf's local space */
  landPoint() { const p = (this.o.pitch * Math.PI) / 180; const hz = this.vEdge * Math.cos(p) * this.tFall; return new THREE.Vector3(0, this.o.groundY - this.o.edge[1], hz + 0.25); }
  private slabState(t: number) {
    const O = this.o, p = (O.pitch * Math.PI) / 180, tau = t - O.start;
    if (tau <= 0) return { phase: 0, s: 0, pos: new THREE.Vector3(), rot: 0 };
    if (tau < this.tEdge) { const s = 0.5 * (this.vEdge / this.tEdge) * tau * tau; return { phase: 1, s, pos: new THREE.Vector3(0, 0, s), rot: 0 }; }
    const tf = tau - this.tEdge, sEdge = 0.5 * this.vEdge * this.tEdge;
    // ballistic from the eave: velocity along the roof (down-slope), gravity; the slab tips nose-down as it goes
    const vz = this.vEdge * Math.cos(p), vy = -this.vEdge * Math.sin(p);
    const pos = new THREE.Vector3(0, vy * tf - 4.9 * tf * tf, vz * tf); return { phase: 2, s: sEdge, pos, rot: Math.min(1.3, tf * 2.6) };
  }
  private slabWorld(t: number) { const st = this.slabState(t), p = (this.o.pitch * Math.PI) / 180; if (st.phase < 2) return new THREE.Vector3(0, -Math.sin(p) * st.s, Math.cos(p) * st.s - 0.3); return st.pos.clone().add(new THREE.Vector3(0, -0.1, -0.2)); }
  update(t: number, cam?: THREE.Camera) {
    const O = this.o, st = this.slabState(t), p = (O.pitch * Math.PI) / 180, roof = this.slab.parent as THREE.Group, landed = t >= this.impactTime;
    this.slab.visible = !landed; this.crack.visible = st.phase >= 1 && !landed ? true : st.phase >= 1; (this.crack.scale as THREE.Vector3).set(1, 1 + 8 * cl(st.s / 0.3), 1);
    if (st.phase < 2) { roof.position.set(0, 0, 0); roof.rotation.set(p, 0, 0); this.slab.position.set(0, 0, st.s); this.slab.rotation.set(0, 0, 0); }
    else { roof.position.copy(st.pos); roof.rotation.set(p + st.rot, 0, 0); this.slab.position.set(0, 0, st.s); }
    this.stay.position.set(0, 0, 0); if (st.phase >= 2) { this.stay.position.copy(st.pos).multiplyScalar(-1); this.stay.parent!.updateMatrix(); }
    // keep the remaining roof snow fixed in eave space while the slab group flies
    if (st.phase >= 2) { this.stay.visible = false; this.crack.visible = false; } else this.stay.visible = true;
    const L = this.landPoint(), ta = t - this.impactTime;
    this.chunks.forEach((c, i) => { c.visible = landed && ta < 4; if (!c.visible) return; const r = c.userData.r as number[], ang = r[0] * 6.28, sp = 1.2 + r[1] * 2.4;
      const T = Math.min(ta, 0.25 + r[2] * 0.35), vx = Math.cos(ang) * sp, vz = Math.sin(ang) * sp * 0.8 + 0.6, vy = 1.5 + r[3] * 2.2;
      const y = Math.max(0, vy * T - 4.9 * T * T); c.position.set(L.x + vx * T, L.y + y + 0.04, L.z + vz * T); c.rotation.set(T * 5 * r[1], T * 4 * r[2], 0); });
    this.pile.visible = landed; if (landed) { const k = sst(0, 0.12, ta); this.pile.position.copy(L); this.pile.scale.set(k, k * 0.9, k); }
    this.puff.update(t, cam); this.trail.update(t, cam);
  }
}

// ---------------------------------------------------------------- icicles (shot 4)
let _iceM: THREE.MeshPhysicalMaterial | null = null;
export function iceMat() { return (_iceM ??= phys({ color: "#d9ecff", roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.82, envMapIntensity: 2.2, ior: 1.31, specularIntensity: 1, emissive: new THREE.Color("#9fc3e6"), emissiveIntensity: 0.06 })); }
function icicleGeo(len: number, r0: number, seed: number) {
  const pts: [number, number][] = []; const N = 22;
  for (let i = 0; i <= N; i++) { const k = i / N, y = -k * len; const rr = r0 * Math.pow(1 - k, 1.35) * (1 + 0.12 * Math.sin(k * 38 + seed) + 0.06 * Math.sin(k * 91 + seed * 2)); pts.push([i === N ? 0.0002 : Math.max(0.0006, rr), y]); }
  pts.unshift([0, 0.004]); const g = latheY(pts.reverse().map(([r, y]) => [r, y]) as [number, number][], 12);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = -v.y / len; v.x += 0.025 * len * k * k * Math.sin(seed * 3); v.z += 0.02 * len * k * k * Math.cos(seed * 5); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
export type IcicleOpts = { edge: V3; yaw?: number; width?: number; count?: number; len?: [number, number]; groundY?: number; breakAt?: number; stagger?: number; seed?: number };
/** A row of icicles hanging under an edge (edge = centre of the row, the row runs along local x). At breakAt (+ a
 *  random stagger each) they shear off near the root, fall, and shatter into shards at groundY. */
export class Icicles {
  obj = new THREE.Group(); private items: { m: THREE.Mesh; stub: THREE.Mesh; shards: THREE.Mesh[]; tb: number; len: number; x: number; z: number; spin: number }[] = []; o: Required<IcicleOpts>;
  constructor(o: IcicleOpts) {
    this.o = { yaw: 0, width: 2.4, count: 14, len: [0.12, 0.55], groundY: 0, breakAt: 0.3, stagger: 0.25, seed: 5, ...o };
    const O = this.o, r = rng(O.seed), M = iceMat(); this.obj.position.copy(v3(O.edge)); this.obj.rotation.y = O.yaw;
    for (let i = 0; i < O.count; i++) {
      const x = (i / (O.count - 1) - 0.5) * O.width + (r() - 0.5) * 0.08, len = lerp(O.len[0], O.len[1], Math.pow(r(), 1.6)), r0 = 0.012 + len * 0.05, z = (r() - 0.5) * 0.03;
      const m = mesh(icicleGeo(len, r0, i + O.seed), M, this.obj, x, 0, z); const cut = 0.12;
      const stub = mesh(icicleGeo(len * cut, r0, i + O.seed), M, this.obj, x, 0, z); stub.scale.y = 1; stub.visible = false;
      const shards: THREE.Mesh[] = []; for (let k = 0; k < 6; k++) { const sg = new THREE.TetrahedronGeometry(r0 * (0.6 + r() * 0.9), 0); sg.scale(1, 2.2, 1); const s = mesh(sg, M, this.obj); s.visible = false; s.userData.r = [r(), r(), r()]; shards.push(s); }
      this.items.push({ m, stub, shards, tb: O.breakAt + r() * O.stagger, len, x, z, spin: (r() - 0.5) * 4 });
    }
  }
  update(t: number) {
    const gY = this.o.groundY - this.o.edge[1];
    for (const it of this.items) {
      const tf = t - it.tb; it.stub.visible = tf >= 0;
      if (tf < 0) { it.m.visible = true; it.m.position.set(it.x, 0, it.z); it.m.rotation.set(0, 0, 0); it.shards.forEach((s) => (s.visible = false)); continue; }
      const fallT = Math.sqrt((2 * Math.max(0.05, -gY - it.len)) / 9.81) + 0.02; const tt = Math.min(tf, fallT);
      const y = -4.9 * tt * tt - 0.01; it.m.visible = tf < fallT; it.m.position.set(it.x, y, it.z); it.m.rotation.set(tt * it.spin * 0.6, 0, tt * it.spin);
      const ts = tf - fallT; it.shards.forEach((s, k) => { s.visible = ts >= 0 && ts < 3; if (!s.visible) return; const rr = s.userData.r as number[], a = rr[0] * 6.28 + k, sp = 0.5 + rr[1] * 1.4, T = Math.min(ts, 0.18 + rr[2] * 0.2);
        s.position.set(it.x + Math.cos(a) * sp * T, gY + 0.01 + Math.max(0, (1 + rr[2] * 1.5) * T - 4.9 * T * T), it.z + Math.sin(a) * sp * T); s.rotation.set(T * 9 * rr[0], T * 7, T * 5 * rr[1]); });
    }
  }
}

// ---------------------------------------------------------------- birds
let _bird: { body: THREE.BufferGeometry; wingIn: THREE.BufferGeometry; wingOut: THREE.BufferGeometry; tail: THREE.BufferGeometry; leg: THREE.BufferGeometry; eye: THREE.BufferGeometry; beak: THREE.BufferGeometry;
  bodyM: THREE.Material; wingM: THREE.Material; darkM: THREE.Material; legM: THREE.Material; eyeM: THREE.Material } | null = null;
function birdKit() {
  if (_bird) return _bird;
  // plumage painted in the body's lathe UV space: u around (0.5 = the back), v from tail (0) to beak (1). House sparrow.
  const plum = ctx2("wfx_sparrow", 512, 512, (g, W, H) => {
    const r = rng(41);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) {
      const u = x / W, v = 1 - y / H, back = Math.cos((u - 0.5) * Math.PI * 2); // 1 on the back, -1 on the belly
      let c: [number, number, number];
      if (back < -0.15) c = [222, 214, 200];                              // pale buff belly
      else if (back < 0.25) c = [176, 160, 140];                          // flanks
      else c = [116, 82, 52];                                             // brown back
      if (v > 0.66 && back > 0.15) c = [118, 116, 118];                   // grey crown
      if (v > 0.6 && v < 0.7 && back > -0.1 && back < 0.6) c = [130, 74, 40]; // chestnut nape band
      if (v > 0.7 && back < 0.35 && back > -0.5) c = [236, 232, 226];     // white cheek
      if (v > 0.62 && v < 0.82 && back < -0.45) c = [30, 26, 24];         // black bib
      if (v > 0.8 && back > 0.1 && back < 0.45) c = [36, 30, 28];          // eye stripe
      const n = fbm(u * 14, v * 22, 3, 3); const k = 0.85 + 0.3 * n;
      g.fillStyle = `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`; g.fillRect(x, y, 2, 1);
    }
    // dark streaks on the back
    for (let i = 0; i < 260; i++) { const u = 0.3 + r() * 0.4, v = 0.15 + r() * 0.45; g.fillStyle = `rgba(30,20,12,${0.35 + r() * 0.4})`; g.beginPath(); g.ellipse(u * W, (1 - v) * H, 2 + r() * 3, 7 + r() * 10, (u - 0.5) * 1.2, 0, 7); g.fill(); }
  });
  const wingT = ctx2("wfx_wing", 256, 256, (g, W, H) => {
    // feathers along local x (root at x=0 -> tip at x=1), leading edge at v=0
    g.fillStyle = "#6f4a2c"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) { const x0 = (i / 14) * W; g.fillStyle = i > 8 ? "#2e2620" : i % 2 ? "#7d5634" : "#5e3e24"; g.fillRect(x0, H * 0.35, W / 14 - 2, H * 0.65); g.fillStyle = "rgba(225,200,160,0.55)"; g.fillRect(x0 + W / 14 - 5, H * 0.38, 3, H * 0.6); }
    g.fillStyle = "#e9e2d4"; g.fillRect(0, H * 0.24, W * 0.62, H * 0.06);   // white wing bar
    g.fillStyle = "#8a5a33"; g.fillRect(0, 0, W * 0.7, H * 0.22);           // chestnut coverts
  });
  // body: lathe along z, evenly spaced profile so the paint lines up
  const prof: [number, number][] = [[0.0, -0.075], [0.014, -0.068], [0.022, -0.055], [0.028, -0.04], [0.031, -0.024], [0.031, -0.008], [0.029, 0.008], [0.025, 0.022], [0.022, 0.034], [0.023, 0.046], [0.021, 0.058], [0.015, 0.068], [0.0, 0.074]];
  const body = latheZ(prof, 20); const p = body.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.x *= 0.88; if (v.z > 0.02) v.y += (v.z - 0.02) * 0.55; if (v.y < 0) v.y *= 1.08; p.setXYZ(i, v.x, v.y, v.z); }
  body.computeVertexNormals();
  const wingShape = (inner: boolean) => { const s = new THREE.Shape();
    if (inner) { s.moveTo(0, 0.012); s.quadraticCurveTo(0.03, 0.016, 0.055, 0.01); s.lineTo(0.055, -0.03); s.quadraticCurveTo(0.025, -0.036, 0, -0.026); s.lineTo(0, 0.012); }
    else { s.moveTo(0, 0.01); s.quadraticCurveTo(0.04, 0.008, 0.075, -0.012); for (let i = 0; i < 5; i++) { const x = 0.075 - i * 0.015, y = -0.016 - i * 0.004; s.lineTo(x - 0.004, y - 0.006); s.lineTo(x - 0.011, y); } s.lineTo(0, -0.03); s.lineTo(0, 0.01); }
    const g = new THREE.ShapeGeometry(s, 6); g.rotateX(-Math.PI / 2); // in XZ, +x outward, -z... after rotation: shape y -> -z, so leading edge (y>0) is at -z; flip
    g.scale(1, 1, -1); const uv = g.attributes.uv, pp = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) / (inner ? 0.055 : 0.075)) * (inner ? 0.45 : 0.55) + (inner ? 0 : 0.45), 1 - (pp.getZ(i) + 0.035) / 0.05);
    const pz = pp; for (let i = 0; i < pz.count; i++) pz.setY(i, 0.004 * Math.sin((pz.getX(i) / 0.07) * Math.PI)); g.computeVertexNormals(); return g; };
  const tailS = new THREE.Shape(); tailS.moveTo(-0.008, 0); tailS.lineTo(-0.019, -0.055); tailS.lineTo(-0.004, -0.05); tailS.lineTo(0, -0.054); tailS.lineTo(0.004, -0.05); tailS.lineTo(0.019, -0.055); tailS.lineTo(0.008, 0); tailS.lineTo(-0.008, 0);
  const tail = new THREE.ShapeGeometry(tailS); tail.rotateX(Math.PI / 2); // y -> z (tail points -z)
  const leg = new THREE.CylinderGeometry(0.0016, 0.0016, 0.03, 5); leg.translate(0, -0.015, 0);
  const beak = new THREE.ConeGeometry(0.0065, 0.016, 8); beak.rotateX(Math.PI / 2);
  _bird = { body, wingIn: wingShape(true), wingOut: wingShape(false), tail, leg, eye: new THREE.SphereGeometry(0.0042, 10, 8), beak,
    bodyM: std({ map: plum, roughness: 0.85 }), wingM: std({ map: wingT, roughness: 0.85, side: THREE.DoubleSide }), darkM: std({ color: "#2b2420", roughness: 0.8, side: THREE.DoubleSide }),
    legM: std({ color: "#9b7c68", roughness: 0.7 }), eyeM: std({ color: "#0b0a0a", roughness: 0.15, envMapIntensity: 1.6 }) };
  return _bird;
}
type Bird = { g: THREE.Group; wings: { sh: THREE.Group; wr: THREE.Group; side: number }[]; legs: THREE.Mesh[]; tail: THREE.Mesh; head: THREE.Group; perch: THREE.Vector3; face: number; delay: number; r: number[] };
/** one small 3D sparrow (forward = +z, feet at the origin) */
export function makeBird() {
  const K = birdKit(), g = new THREE.Group(), core = new THREE.Group(); g.add(core); core.position.y = 0.034;
  const head = new THREE.Group(); core.add(head);
  mesh(K.body, K.bodyM, head);
  for (const s of [1, -1]) { const e = mesh(K.eye, K.eyeM, head, s * 0.0175, 0.018, 0.056, false); e.scale.set(0.6, 1, 1); }
  mesh(K.beak, K.darkM, head, 0, 0.012, 0.078, false);
  const tail = mesh(K.tail, K.darkM, core, 0, 0.004, -0.062); tail.rotation.x = -0.25;
  const wings: Bird["wings"] = [];
  for (const s of [1, -1]) { const sh = new THREE.Group(); sh.position.set(s * 0.02, 0.016, 0.012); sh.scale.x = s; core.add(sh); mesh(K.wingIn, K.wingM, sh);
    const wr = new THREE.Group(); wr.position.x = 0.054; sh.add(wr); mesh(K.wingOut, K.wingM, wr); wings.push({ sh, wr, side: s }); }
  const legs: THREE.Mesh[] = []; for (const s of [1, -1]) legs.push(mesh(K.leg, K.legM, g, s * 0.007, 0.034, 0.004, false));
  return { g, core, head, wings, legs, tail };
}
export type FlockOpts = { a: V3; b: V3; sag?: number; count?: number; burstAt?: number; away?: V3; seed?: number; scale?: number };
/** Birds perched along a wire from a to b (sagging by `sag` at the middle). At burstAt they all launch (each with a
 *  short random delay), flap hard and climb away along `away`. Before that they shuffle and turn their heads. */
export class BirdFlock {
  obj = new THREE.Group(); private birds: (Bird & { core: THREE.Group })[] = []; o: Required<FlockOpts>;
  constructor(o: FlockOpts) {
    this.o = { sag: 0.25, count: 9, burstAt: 1, away: [0.3, 0.6, 1], seed: 4, scale: 1.25, ...o };
    const O = this.o, r = rng(O.seed), A = v3(O.a), B = v3(O.b), used: number[] = [];
    for (let i = 0; i < O.count; i++) {
      let s = 0; for (let k = 0; k < 30; k++) { s = 0.1 + r() * 0.8; if (used.every((u) => Math.abs(u - s) * A.distanceTo(B) > 0.22)) break; } used.push(s);
      const p = A.clone().lerp(B, s); p.y -= O.sag * 4 * s * (1 - s);
      const b = makeBird(); b.g.scale.setScalar(O.scale * (0.9 + r() * 0.2)); this.obj.add(b.g);
      const wireDir = Math.atan2(B.x - A.x, B.z - A.z), face = wireDir + (r() < 0.5 ? Math.PI / 2 : -Math.PI / 2) + (r() - 0.5) * 0.5;
      this.birds.push({ ...b, perch: p.add(new THREE.Vector3(0, 0.004, 0)), face, delay: r() * 0.28, r: [r(), r(), r(), r(), r()] });
    }
  }
  update(t: number) {
    const O = this.o, away = v3(O.away).normalize();
    for (const b of this.birds) {
      const tl = t - O.burstAt - b.delay, r = b.r;
      if (tl < 0) {   // perched: wings folded along the back, small head turns and a tail flick
        b.g.position.copy(b.perch); b.g.rotation.set(0, b.face + 0.25 * Math.sin(t * 0.9 + r[0] * 9) * (Math.sin(t * 2.1 + r[1] * 5) > 0.6 ? 1 : 0), 0);
        b.core.rotation.set(-0.32, 0, 0); b.head.rotation.set(0, 0, 0); b.head.rotation.y = 0.35 * Math.sin(Math.floor(t * 1.7 + r[2] * 4) * 2.3 + r[3]) * 0.6;
        b.tail.rotation.x = -0.25 + 0.15 * Math.max(0, Math.sin(t * 5 + r[4] * 9) - 0.85) * 6;
        const crouch = tl > -0.08 ? (tl + 0.08) / 0.08 : 0; b.core.position.y = 0.034 - 0.008 * crouch;
        for (const w of b.wings) { w.sh.rotation.set(0.05, -1.45, -0.25); w.wr.rotation.set(0, -2.6, 0); }
        b.legs.forEach((l) => (l.visible = true)); continue;
      }
      // flight: launch velocity up and away with per-bird scatter, accelerating away
      const side = new THREE.Vector3(-away.z, 0, away.x), sc = (r[0] - 0.5) * 1.6;
      const v0 = away.clone().multiplyScalar(2.2 + r[1]).add(new THREE.Vector3(0, 2.6 + r[2] * 1.2, 0)).addScaledVector(side, sc);
      const acc = away.clone().multiplyScalar(2.5).add(new THREE.Vector3(0, -1.2, 0)).addScaledVector(side, sc * 0.8);
      const pos = b.perch.clone().addScaledVector(v0, tl).addScaledVector(acc, 0.5 * tl * tl), vel = v0.clone().addScaledVector(acc, tl);
      b.g.position.copy(pos); b.g.rotation.set(0, Math.atan2(vel.x, vel.z), 0);
      const pitch = -Math.atan2(vel.y, Math.hypot(vel.x, vel.z)); b.core.rotation.set(pitch * 0.8, 0, Math.sin(tl * 3 + r[3] * 6) * 0.25); b.core.position.y = 0.034;
      b.head.rotation.set(-pitch * 0.4, 0, 0); b.tail.rotation.x = -0.05;
      const f = 13 + r[4] * 3, ph = tl * f * Math.PI * 2, open = sst(0, 0.06, tl);
      for (const w of b.wings) { const flap = Math.sin(ph), down = flap < 0 ? 1.2 : 1;
        w.sh.rotation.set(0, lerp(-1.45, -0.1, open), lerp(-0.25, flap * 1.05 * down, open)); w.wr.rotation.set(0, lerp(-2.6, 0.15 * Math.sin(ph - 0.6), open), lerp(0, Math.sin(ph - 0.7) * 0.5, open)); }
      b.legs.forEach((l) => (l.visible = tl < 0.12));
    }
  }
}

// ---------------------------------------------------------------- frost crawl over the lens (shot 31 -> frame 1)
/** Lens / windshield frost: R = crystal brightness, G = when each crystal forms (0..1), B = when the haze forms (0..1).
 *  Crystals grow inward from the frame edges and from the snowflake at (fu, fv). Same texture every call. */
export function frostTexture(fu = 0.58, fv = 0.46) {
  const key = "wfx_frost" + fu + fv; const hit = texCache.get(key); if (hit) return hit;
  const W = 720, H = 1280, r = rng(17);
  const cr = document.createElement("canvas"); cr.width = W; cr.height = H; const gc = cr.getContext("2d")!;
  const ct = document.createElement("canvas"); ct.width = W; ct.height = H; const gt = ct.getContext("2d")!;
  gc.fillStyle = "#000"; gc.fillRect(0, 0, W, H); gt.fillStyle = "#fff"; gt.fillRect(0, 0, W, H);
  // dendritic ice ferns: each branch grows along a direction, spawning side branches at about +-60 degrees
  type Seg = { x0: number; y0: number; x1: number; y1: number; t: number; w: number; a: number };
  const segs: Seg[] = [];
  const grow = (x: number, y: number, ang: number, len: number, t0: number, depth: number, w: number) => {
    let cx = x, cy = y, a = ang, tt = t0; const step = 6 + depth * -1.2;
    const n = Math.floor(len / Math.max(2.5, step));
    for (let i = 0; i < n; i++) {
      a += (r() - 0.5) * 0.16; const nx = cx + Math.cos(a) * step, ny = cy + Math.sin(a) * step; const nt = tt + step / 1400;
      segs.push({ x0: cx, y0: cy, x1: nx, y1: ny, t: nt, w: w * (1 - (i / n) * 0.6), a: 0.95 - depth * 0.16 }); cx = nx; cy = ny; tt = nt;
      if (depth < 3 && r() < 0.34) { const s = r() < 0.5 ? 1 : -1; grow(cx, cy, a + s * (1.0 + (r() - 0.5) * 0.25), len * (0.2 + r() * 0.3) * (1 - i / n), tt, depth + 1, w * 0.6); }
      if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) break;
    }
  };
  // from the edges (the corners first), aiming inward
  for (let i = 0; i < 46; i++) {
    const e = Math.floor(r() * 4), k = r(); let x = 0, y = 0;
    if (e === 0) { x = k * W; y = -5; } else if (e === 1) { x = W + 5; y = k * H; } else if (e === 2) { x = k * W; y = H + 5; } else { x = -5; y = k * H; }
    const cx = W / 2 + (r() - 0.5) * W * 0.4, cy = H / 2 + (r() - 0.5) * H * 0.4, ang = Math.atan2(cy - y, cx - x) + (r() - 0.5) * 0.9;
    const corner = Math.min(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y)) / H;
    grow(x, y, ang, 260 + r() * 420, 0.05 + corner * 0.35 + r() * 0.1, 0, 2.6 + r() * 1.6);
  }
  // from the snowflake: six arms, then the rest of the pane
  for (let i = 0; i < 6; i++) grow(fu * W, fv * H, (i / 6) * Math.PI * 2 + 0.2, 330 + r() * 160, 0.0, 0, 3.2);
  for (let i = 0; i < 10; i++) grow(fu * W + (r() - 0.5) * 60, fv * H + (r() - 0.5) * 60, r() * 6.28, 180 + r() * 160, 0.12 + r() * 0.1, 1, 2.2);
  const tmax = segs.reduce((m, s) => Math.max(m, s.t), 0.001);
  segs.sort((a, b) => b.t - a.t);   // latest first, so the earliest time wins where strokes overlap
  gc.lineCap = gt.lineCap = "round";
  for (const s of segs) {
    const tn = Math.min(1, s.t / tmax) * 0.92;
    gc.strokeStyle = `rgba(255,255,255,${s.a})`; gc.lineWidth = s.w; gc.beginPath(); gc.moveTo(s.x0, s.y0); gc.lineTo(s.x1, s.y1); gc.stroke();
    const tv = Math.round(tn * 255); gt.strokeStyle = `rgb(${tv},${tv},${tv})`; gt.lineWidth = s.w + 2; gt.beginPath(); gt.moveTo(s.x0, s.y0); gt.lineTo(s.x1, s.y1); gt.stroke();
  }
  // fine crystal grain between the ferns
  for (let i = 0; i < 9000; i++) { const x = r() * W, y = r() * H; gc.fillStyle = `rgba(255,255,255,${0.08 + r() * 0.22})`; gc.fillRect(x, y, 1 + r() * 2, 1); }
  const dc = gc.getImageData(0, 0, W, H).data, dt = gt.getImageData(0, 0, W, H).data;
  const out = document.createElement("canvas"); out.width = W; out.height = H; const go = out.getContext("2d")!; const od = go.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4, u = x / W, v = y / H;
    const edge = Math.min(u, 1 - u, (v) * 0.5625, (1 - v) * 0.5625) / 0.5;   // 0 at the frame edge .. 1 in the middle
    const fl = Math.hypot((u - fu) * 0.5625, v - fv) / 0.6;
    const haze = Math.min(edge * 0.95, fl * 0.9 + 0.05) + (fbm(u * 5, v * 9, 4.2, 4) - 0.5) * 0.28;
    od.data[o] = dc[o]; od.data[o + 1] = dt[o]; od.data[o + 2] = Math.round(cl(haze) * 255); od.data[o + 3] = 255;
  }
  go.putImageData(od, 0, 0);
  const t = new THREE.CanvasTexture(out); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; texCache.set(key, t); return t;
}
function flakeTex() {
  return ctx2("wfx_flake", 256, 256, (g) => {
    g.translate(128, 128); g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineCap = "round";
    for (let i = 0; i < 6; i++) { g.save(); g.rotate((i / 6) * Math.PI * 2); g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -108); g.stroke();
      for (const [y, l] of [[-34, 30], [-60, 26], [-84, 17]] as [number, number][]) { g.lineWidth = 6; g.beginPath(); g.moveTo(0, y); g.lineTo(l, y - l * 0.75); g.moveTo(0, y); g.lineTo(-l, y - l * 0.75); g.stroke(); }
      g.restore(); }
    g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.lineTo(Math.sin(a) * 20, -Math.cos(a) * 20); } g.fill();
  }, false);
}
const FR_FS = `uniform sampler2D uTex; uniform sampler2D uFlake; uniform float uK; uniform vec3 uFl; uniform float uFlA; uniform float uAspect; uniform vec3 uTint; uniform float uBright;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec4 f = texture2D(uTex, vUv);
  float haze = smoothstep(uK + 0.02, uK - 0.1, f.b);
  float crys = f.r * smoothstep(uK + 0.01, uK - 0.04, f.g);
  float sp = step(0.985, h(floor(vUv * vec2(720.0, 1280.0)))) * crys;
  float a = haze * 0.42 + crys * 0.8; vec3 col = mix(uTint, vec3(1.0), crys * 0.7) * uBright + sp * 0.6;
  // the landed snowflake (aspect-correct), slightly out of focus while it falls in
  vec2 d = (vUv - uFl.xy) * vec2(uAspect, 1.0) / uFl.z; float fa = 0.0; if (abs(d.x) < 0.5 && abs(d.y) < 0.5) fa = texture2D(uFlake, d + 0.5).a * uFlA;
  a = max(a, fa); col = mix(col, vec3(1.0) * uBright * 1.05, fa);
  gl_FragColor = vec4(col, clamp(a, 0.0, 0.97));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** Camera-attached frost: a quad just in front of the lens. set(k) or update(t, cam): k = (t - start) / dur.
 *  The snowflake lands at landAt (seconds) on the lens at flake = [u, v] and the frost grows out from it and the edges.
 *  At k = 1 the frame is a frosted pane, matching shot 1's frosted windshield (use frostTexture() there). */
export class FrostCrawl {
  obj: THREE.Mesh; mat: THREE.ShaderMaterial; o: { start: number; dur: number; flake: [number, number]; landAt: number; dist: number };
  constructor(o: { start?: number; dur?: number; flake?: [number, number]; landAt?: number; dist?: number } = {}) {
    this.o = { start: 0.3, dur: 1.0, flake: [0.58, 0.46], landAt: 0.15, dist: 0.12, ...o };
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false,
      uniforms: { uTex: { value: frostTexture(this.o.flake[0], 1 - this.o.flake[1]) }, uFlake: { value: flakeTex() }, uK: { value: 0 }, uFl: { value: new THREE.Vector3(this.o.flake[0], this.o.flake[1], 0.06) },
        uFlA: { value: 0 }, uAspect: { value: 9 / 16 }, uTint: { value: new THREE.Color("#cfdff0") }, uBright: { value: 1 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: FR_FS });
    this.mat.userData.noInk = true;
    this.obj = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat); this.obj.frustumCulled = false; this.obj.renderOrder = 999; this.obj.userData.noInk = true; this.obj.castShadow = false;
  }
  update(t: number, cam: THREE.PerspectiveCamera) {
    const O = this.o, k = cl((t - O.start) / O.dur), lf = t - O.landAt; this.set(k);
    // the flake drifts in large and soft, then sits on the glass
    const U = this.mat.uniforms; U.uFlA.value = sst(-0.25, 0, lf) * 0.95 * (1 - sst(0.6, 1.0, k)); (U.uFl.value as THREE.Vector3).z = lf < 0 ? 0.06 * (1 + 2.5 * cl(-lf / 0.25)) : 0.06;
    // follow the camera: quad at dist in front, filling the view
    const d = Math.max(O.dist, cam.near * 1.5), h = 2 * d * Math.tan((cam.fov * Math.PI) / 360), w = h * cam.aspect; U.uAspect.value = cam.aspect;
    const par = this.obj.parent; cam.updateMatrixWorld();
    const wp = new THREE.Vector3(0, 0, -d).applyMatrix4(cam.matrixWorld), wq = cam.getWorldQuaternion(new THREE.Quaternion());
    if (par) { par.updateMatrixWorld(); const inv = par.matrixWorld.clone().invert(); wp.applyMatrix4(inv); const pq = par.getWorldQuaternion(new THREE.Quaternion()).invert(); wq.premultiply(pq); }
    this.obj.position.copy(wp); this.obj.quaternion.copy(wq); this.obj.scale.set(w * 1.02, h * 1.02, 1);
  }
  set(k: number) { this.mat.uniforms.uK.value = k <= 0 ? -0.2 : k * 1.08; }
  /** frost colour and brightness for the shot's light */
  setLight(tint: THREE.ColorRepresentation, bright = 1) { (this.mat.uniforms.uTint.value as THREE.Color).set(tint); this.mat.uniforms.uBright.value = bright; }
}

/** Frost for a car window (or any glass mesh): the same ferns as the shot-1 windscreen (frostTexture), fully grown (k = 1), mapped by the glass's
 *  own two largest extents. Replace the glass material with it. */
const FROST_MATS = new Set<THREE.ShaderMaterial>();
export function frostBright(b: number) { for (const m of FROST_MATS) m.uniforms.uBright.value = b; }
export function frostGlassMat(mesh: THREE.Mesh, k = 1, tint: THREE.ColorRepresentation = "#cfdff0"): THREE.ShaderMaterial {
  const geo = mesh.geometry; geo.computeBoundingBox(); const b = geo.boundingBox!, sz = b.getSize(new THREE.Vector3()), ids = [0, 1, 2].sort((p, q) => sz.getComponent(q) - sz.getComponent(p));
  const ax = (i: number) => new THREE.Vector3(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { uTex: { value: frostTexture(0.5, 0.5) }, uK: { value: k }, uTint: { value: new THREE.Color(tint) }, uBright: { value: 0.92 }, uA: { value: ax(ids[0]) }, uB: { value: ax(ids[1]) },
      uMin: { value: new THREE.Vector2(b.min.getComponent(ids[0]), b.min.getComponent(ids[1])) }, uSize: { value: new THREE.Vector2(Math.max(1e-3, sz.getComponent(ids[0])), Math.max(1e-3, sz.getComponent(ids[1]))) } },
    vertexShader: "uniform vec3 uA; uniform vec3 uB; uniform vec2 uMin; uniform vec2 uSize; varying vec2 vUv; void main(){ vUv = vec2(dot(position, uA) - uMin.x, dot(position, uB) - uMin.y) / uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D uTex; uniform float uK; uniform vec3 uTint; uniform float uBright; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec4 f = texture2D(uTex, vUv); float haze = smoothstep(uK + 0.02, uK - 0.1, f.b); float crys = f.r * smoothstep(uK + 0.01, uK - 0.04, f.g);
        float sp = step(0.985, h(floor(vUv * vec2(360.0, 640.0)))) * crys; float a = clamp(haze * 0.66 + crys * 0.8, 0.0, 0.95); vec3 col = (mix(uTint, vec3(1.0), crys * 0.7) + sp * 0.5) * uBright;
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  m.userData.noInk = true; FROST_MATS.add(m); return m;
}

// ================================================================ PROPS
/** where a hand grips a prop (local position + the axis the fingers wrap around) */
export type Grip = { pos: THREE.Vector3; axis: THREE.Vector3 };
const grip = (g: THREE.Object3D, p: V3, a: V3) => { g.userData.grip = { pos: v3(p), axis: v3(a).normalize() } as Grip; };

// ---------------------------------------------------------------- flashlight
function knurlTex() {
  return ctx2("wfx_knurl", 256, 256, (g, W, H) => {
    // a height map of diamond knurling, written straight as a tangent-space normal map
    const id = g.createImageData(W, H), d = id.data, F = 16;
    const hgt = (x: number, y: number) => { const a = Math.abs(((x + y) / W) * F % 1 - 0.5), b = Math.abs(((x - y + W) / W) * F % 1 - 0.5); return Math.min(a, b); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1); const n = new THREE.Vector3(-dx * 18, -dy * 18, 1).normalize();
      const o = (y * W + x) * 4; d[o] = (n.x * 0.5 + 0.5) * 255; d[o + 1] = (n.y * 0.5 + 0.5) * 255; d[o + 2] = (n.z * 0.5 + 0.5) * 255; d[o + 3] = 255; }
    g.putImageData(id, 0, 0);
  }, false);
}
const BEAM_VS = `varying vec3 vN; varying vec3 vV; varying float vL; uniform float uLen;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vL = clamp(position.z / uLen, 0.0, 1.0); gl_Position = projectionMatrix * mv; }`;
const BEAM_FS = `uniform vec3 uCol; uniform float uI; uniform float uT; varying vec3 vN; varying vec3 vV; varying float vL;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.8); float a = uI * f * pow(1.0 - vL, 1.6) * (0.25 + 0.75 * smoothstep(0.0, 0.04, vL));
  gl_FragColor = vec4(uCol * a, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export type Flashlight = THREE.Group & { setOn(on: boolean): void; setVolume(v: number): void; light: THREE.SpotLight; beam: THREE.Mesh; lens: THREE.Mesh; on: boolean; update(t: number, cam?: THREE.Camera): void };
/** A black aluminium police flashlight, 31 cm, lens toward +z. Real SpotLight (shadows) aimed along +z from the lens,
 *  a soft volumetric cone (setVolume: ~1 at night, ~0.15 in daylight), a lens glow when it looks at the camera. */
export function flashlight(o: { intensity?: number; angle?: number; color?: THREE.ColorRepresentation; range?: number; shadow?: boolean } = {}): Flashlight {
  const g = new THREE.Group() as Flashlight;
  const kn = knurlTex().clone(); kn.needsUpdate = true; kn.repeat.set(10, 3);
  const body = std({ color: "#17181b", metalness: 0.75, roughness: 0.36, envMapIntensity: 1.1 }), knurl = std({ color: "#1b1c20", metalness: 0.75, roughness: 0.42, normalMap: kn, envMapIntensity: 1.1 });
  const alu = std({ color: "#9ea3a8", metalness: 1, roughness: 0.3 }), rubber = std({ color: "#0d0d0e", roughness: 0.75 });
  // body sections along z (tail at 0, lens at 0.31)
  mesh(latheZ([[0, 0], [0.012, 0.0], [0.0165, 0.002], [0.0175, 0.006], [0.0175, 0.012], [0.0168, 0.0135], [0.0175, 0.015], [0.0175, 0.022], [0.0166, 0.024], [0.0166, 0.05]], 40), body, g);
  mesh(latheZ([[0.0166, 0.05], [0.0168, 0.052], [0.0168, 0.148], [0.0166, 0.15]], 40), knurl, g);
  mesh(latheZ([[0.0166, 0.15], [0.0166, 0.192], [0.0172, 0.196], [0.0215, 0.218], [0.026, 0.236], [0.0298, 0.262], [0.0305, 0.266], [0.0305, 0.296], [0.031, 0.298], [0.031, 0.305], [0.0285, 0.307]], 48), body, g);
  for (const z of [0.153, 0.16, 0.167]) mesh(latheZ([[0.0166, z], [0.0172, z + 0.0015], [0.0166, z + 0.003]], 40), body, g);  // grip rings
  mesh(latheZ([[0.0306, 0.2955], [0.0318, 0.297], [0.0318, 0.309], [0.0292, 0.3105]], 48), alu, g);   // bezel
  // reflector (parabolic, mirror) and the LED, behind the lens
  const refl = latheZ(Array.from({ length: 12 }, (_, i) => { const r = 0.004 + (i / 11) * 0.024; return [r, 0.276 + (r * r) / 0.04 * 0.75] as [number, number]; }), 40);
  mesh(refl, std({ color: "#f2f2f2", metalness: 1, roughness: 0.06, side: THREE.DoubleSide, envMapIntensity: 1.4 }), g, 0, 0, 0, false);
  const led = mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.0015, 16).rotateX(Math.PI / 2), std({ color: "#f6edc8", emissive: new THREE.Color("#fff3d4"), emissiveIntensity: 0 }), g, 0, 0, 0.2775, false);
  const lens = mesh(new THREE.CircleGeometry(0.0288, 40), phys({ color: "#ffffff", roughness: 0.02, transparent: true, opacity: 0.18, clearcoat: 1, envMapIntensity: 1.8, emissive: new THREE.Color("#fff6e2"), emissiveIntensity: 0 }), g, 0, 0, 0.3045, false);
  // rubber switch boot on the side near the neck + lanyard ring at the tail
  mesh(new THREE.SphereGeometry(0.0075, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1.4), rubber, g, 0, 0.0163, 0.178);
  mesh(new THREE.TorusGeometry(0.0085, 0.0016, 8, 24), alu, g, 0, 0, -0.006).rotation.y = Math.PI / 2;
  // the light
  const L = new THREE.SpotLight(o.color ?? "#fff1d8", o.intensity ?? 60, o.range ?? 30, o.angle ?? 0.3, 0.55, 2);
  L.position.set(0, 0, 0.3); L.target.position.set(0, 0, 2); g.add(L, L.target);
  L.castShadow = o.shadow ?? true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.02; L.shadow.camera.near = 0.05; L.shadow.camera.far = o.range ?? 30;
  const len = Math.min(o.range ?? 30, 9), ang = o.angle ?? 0.3;
  const cone = new THREE.CylinderGeometry(Math.tan(ang * 0.85) * len, 0.027, len, 40, 16, true); cone.rotateX(Math.PI / 2); cone.translate(0, 0, len / 2);
  const bm = new THREE.ShaderMaterial({ vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uCol: { value: new THREE.Color(o.color ?? "#fff1d8") }, uI: { value: 0.22 }, uLen: { value: len }, uT: { value: 0 } } }); bm.userData.noInk = true;
  const beam = new THREE.Mesh(cone, bm); beam.position.z = 0.3; beam.renderOrder = 7; beam.userData.noInk = true; beam.frustumCulled = false; g.add(beam);
  // lens glow sprite (bright when the flashlight points at the camera)
  const glowT = ctx2("wfx_glow", 128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.15, "rgba(255,244,220,0.8)"); gr.addColorStop(0.5, "rgba(255,230,190,0.12)"); gr.addColorStop(1, "rgba(255,230,190,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: "#ffffff", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); glow.scale.setScalar(0.22); glow.position.z = 0.312; glow.userData.noInk = true; g.add(glow);
  let vol = 1;
  g.light = L; g.beam = beam; g.lens = lens; g.on = true;
  g.setOn = (on: boolean) => { g.on = on; L.visible = on; beam.visible = on; glow.visible = on; (led.material as THREE.MeshStandardMaterial).emissiveIntensity = on ? 6 : 0; (lens.material as THREE.MeshPhysicalMaterial).emissiveIntensity = on ? 0.8 : 0; };
  g.setVolume = (v: number) => { vol = v; bm.uniforms.uI.value = 0.22 * v; };
  g.update = (_t: number, cam?: THREE.Camera) => { if (!cam || !g.on) return; const cp = cam.getWorldPosition(new THREE.Vector3()), lp = lens.getWorldPosition(new THREE.Vector3()), dir = new THREE.Vector3(0, 0, 1).transformDirection(lens.matrixWorld);
    const k = Math.max(0, dir.dot(cp.clone().sub(lp).normalize())); (glow.material as THREE.SpriteMaterial).opacity = Math.pow(k, 6) * Math.min(1, vol + 0.3); };
  g.setOn(true); grip(g, [0, 0, 0.1], [0, 0, 1]); g.userData.noInk = true;
  return g;
}

// ---------------------------------------------------------------- coffee
function sleeveTex() {
  return ctx2("wfx_sleeve", 1024, 256, (g, W, H) => {
    g.fillStyle = "#a9814f"; g.fillRect(0, 0, W, H); const r = rng(9);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,40,20" : "230,200,160"},${0.05 + r() * 0.08})`; g.fillRect(r() * W, r() * H, 1 + r() * 3, 1); }
    for (let x = 0; x < W; x += 6) { g.fillStyle = "rgba(0,0,0,0.05)"; g.fillRect(x, 0, 2, H); }
    for (const cx of [W * 0.25, W * 0.75]) {   // printed twice around the sleeve
      g.fillStyle = "#2b2118"; g.beginPath(); g.arc(cx, H * 0.5, 74, 0, 7); g.fill(); g.fillStyle = "#a9814f"; g.beginPath(); g.arc(cx, H * 0.5, 64, 0, 7); g.fill();
      g.fillStyle = "#2b2118"; g.textAlign = "center"; g.textBaseline = "middle"; fitText(g, "BLACK ICE", cx, H * 0.43, 30, 118); fitText(g, "COFFEE CO.", cx, H * 0.6, 20, 104, "700");
      g.strokeStyle = "#2b2118"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 20, H * 0.25); g.lineTo(cx, H * 0.18); g.lineTo(cx + 20, H * 0.25); g.stroke();
    }
  });
}
function cupTex() {
  return ctx2("wfx_cup", 512, 256, (g, W, H) => { g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, W, H); g.fillStyle = "#2b2118"; g.fillRect(0, H * 0.06, W, 6); const r = rng(3);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(120,110,90,${r() * 0.05})`; g.fillRect(r() * W, r() * H, 2, 1); } });
}
export type Coffee = THREE.Group & { update(t: number, cam?: THREE.Camera): void; steam?: Vapour };
/** A to-go paper cup (black lid, kraft sleeve, BLACK ICE COFFEE CO.) or a ceramic diner mug of black coffee. Base at
 *  y = 0. With steam (default) it puffs from the sip hole / the coffee; call update(t, cam). */
export function coffeeCup(o: { kind?: "paper" | "mug"; steam?: boolean; seed?: number } = {}): Coffee {
  const g = new THREE.Group() as Coffee; let top: THREE.Vector3;
  if ((o.kind ?? "paper") === "paper") {
    const H = 0.135, R0 = 0.031, R1 = 0.045, rAt = (y: number) => lerp(R0, R1, y / H);
    const paper = std({ map: cupTex(), roughness: 0.7 }), inner = std({ color: "#e8e2d6", roughness: 0.8, side: THREE.BackSide });
    mesh(latheY([[0.0, 0.0005], [R0 - 0.002, 0], [R0, 0.002], [rAt(H - 0.004), H - 0.004]], 48), paper, g);
    mesh(latheY([[R0 - 0.0005, 0.004], [rAt(H - 0.003) - 0.0006, H - 0.003]], 48), inner, g);
    mesh(new THREE.TorusGeometry(R1 - 0.0004, 0.0022, 10, 56).rotateX(Math.PI / 2), paper, g, 0, H - 0.002, 0);
    // corrugated kraft sleeve
    const sl = latheY(Array.from({ length: 2 }, (_, i) => { const y = 0.032 + i * 0.058; return [rAt(y) + 0.0016, y] as [number, number]; }), 96);
    const sp = sl.attributes.position, vv = new THREE.Vector3(); for (let i = 0; i < sp.count; i++) { vv.fromBufferAttribute(sp, i); const a = Math.atan2(vv.z, vv.x), k = 1 + 0.008 * Math.sin(a * 48); sp.setXYZ(i, vv.x * k, vv.y, vv.z * k); } sl.computeVertexNormals();
    mesh(sl, std({ map: sleeveTex(), roughness: 0.9 }), g);
    // black polystyrene lid: skirt, raised drink-through rim, recessed top, sip hole, vent hole
    const lidM = std({ color: "#121214", roughness: 0.32, metalness: 0, envMapIntensity: 1.2 });
    mesh(latheY([[R1 + 0.0028, H - 0.006], [R1 + 0.003, H + 0.004], [R1 + 0.0015, H + 0.006], [R1 - 0.002, H + 0.012], [R1 - 0.0035, H + 0.016], [R1 - 0.006, H + 0.017], [R1 - 0.009, H + 0.012], [R1 - 0.012, H + 0.0105], [0.0, H + 0.0105]], 64), lidM, g);
    const hole = mesh(new THREE.CircleGeometry(1, 24), std({ color: "#020202", roughness: 1 }), g, 0, 0, 0, false); hole.scale.set(0.006, 0.0022, 1);
    const ha = Math.PI * 0.5, hr = R1 - 0.006; hole.position.set(Math.cos(ha) * hr * 0.98, H + 0.0172, Math.sin(ha) * hr * 0.98); hole.rotation.x = -Math.PI / 2 + 0.25;
    mesh(new THREE.CircleGeometry(0.0013, 12), std({ color: "#020202" }), g, 0, H + 0.0106, -0.02, false).rotation.x = -Math.PI / 2;
    top = hole.position.clone().add(new THREE.Vector3(0, 0.004, 0));
    grip(g, [0, 0.065, 0], [0, 1, 0]);
  } else {
    const ceramic = phys({ color: "#efe9dc", roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.08, envMapIntensity: 1.1 });
    const band = phys({ color: "#7a1f1c", roughness: 0.2, clearcoat: 0.8 });
    const out: [number, number][] = [[0.0, 0.0], [0.03, 0.0], [0.034, 0.003], [0.036, 0.008], [0.04, 0.03], [0.042, 0.06], [0.043, 0.088], [0.0435, 0.094], [0.0425, 0.097], [0.039, 0.096], [0.0375, 0.09], [0.036, 0.06], [0.033, 0.02], [0.0, 0.016]];
    mesh(latheY(out, 64), ceramic, g);
    mesh(latheY([[0.0428, 0.074], [0.0432, 0.08]], 64), band, g); mesh(latheY([[0.0402, 0.03], [0.0408, 0.034]], 64), band, g);
    // the coffee: dark, glossy, with a thin crema ring at the wall
    const cof = mesh(new THREE.CircleGeometry(0.0368, 48), phys({ color: "#1a0d06", roughness: 0.04, clearcoat: 1, envMapIntensity: 1.3 }), g, 0, 0.084, 0, false); cof.rotation.x = -Math.PI / 2;
    const crema = mesh(new THREE.RingGeometry(0.033, 0.0369, 48), std({ color: "#6b4024", roughness: 0.5 }), g, 0, 0.0841, 0, false); crema.rotation.x = -Math.PI / 2;
    const path = new THREE.CubicBezierCurve3(new THREE.Vector3(0.039, 0.078, 0), new THREE.Vector3(0.078, 0.084, 0), new THREE.Vector3(0.076, 0.02, 0), new THREE.Vector3(0.037, 0.026, 0));
    mesh(new THREE.TubeGeometry(path, 30, 0.0065, 12).scale(1, 1, 1.4), ceramic, g);
    top = new THREE.Vector3(0, 0.088, 0);
    grip(g, [0.064, 0.05, 0], [0, 1, 0]);
  }
  if (o.steam !== false) { const s = steam(() => top.clone(), { seed: o.seed ?? 2 }); g.add(s.obj); g.steam = s; }
  g.update = (t: number, cam?: THREE.Camera) => { g.steam?.update(t, cam); };
  g.userData.noInk = true; return g;
}

// ---------------------------------------------------------------- money
function rosette(g: CanvasRenderingContext2D, cx: number, cy: number, R: number, col: string, k = 7, lines = 26) {
  g.strokeStyle = col; g.lineWidth = 0.9;
  for (let j = 0; j < lines; j++) { g.beginPath(); const ph = (j / lines) * Math.PI * 2;
    for (let i = 0; i <= 360; i++) { const a = (i / 360) * Math.PI * 2, r = R * (0.62 + 0.3 * Math.sin(k * a + ph) * Math.cos(3 * a - ph * 0.5)); const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
}
function noteTex(back: boolean) {
  return ctx2("wfx_note" + (back ? "b" : "f"), 1024, 434, (g, W, H) => {
    const r = rng(back ? 5 : 3);
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#c9d3b8"); bg.addColorStop(0.5, "#dfe2c8"); bg.addColorStop(1, "#c3ceb4"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // guilloche wave lines across the paper
    g.lineWidth = 0.7; for (let j = 0; j < 70; j++) { g.strokeStyle = j % 3 ? "rgba(80,110,88,0.18)" : "rgba(184,120,52,0.16)"; g.beginPath(); for (let x = 0; x <= W; x += 4) { const y = (j / 70) * H + 7 * Math.sin(x / 37 + j * 0.6) + 4 * Math.sin(x / 13 - j); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    // ornate frame
    g.strokeStyle = "#3f5d48"; g.lineWidth = 6; g.strokeRect(18, 18, W - 36, H - 36); g.lineWidth = 1.5; g.strokeRect(30, 30, W - 60, H - 60);
    for (let x = 36; x < W - 36; x += 9) { g.fillStyle = "rgba(63,93,72,0.55)"; g.fillRect(x, 22, 4, 4); g.fillRect(x, H - 26, 4, 4); }
    const ink = "#2f4a3a", amber = "#a5652a";
    if (!back) {
      rosette(g, 250, H / 2, 118, "rgba(47,74,58,0.55)", 9, 30); rosette(g, 250, H / 2, 70, "rgba(165,101,42,0.6)", 5, 18);
      // central medallion: pine and mountain, engraved hatching
      g.save(); g.beginPath(); g.ellipse(250, H / 2, 58, 70, 0, 0, 7); g.clip(); g.fillStyle = "#e9e8d4"; g.fillRect(180, 130, 140, 180);
      for (let y = 140; y < 300; y += 3) { g.strokeStyle = `rgba(47,74,58,${0.2 + 0.4 * (y / 300)})`; g.beginPath(); g.moveTo(180, y); g.lineTo(320, y); g.stroke(); }
      g.fillStyle = ink; g.beginPath(); g.moveTo(190, 260); g.lineTo(235, 190); g.lineTo(260, 220); g.lineTo(290, 175); g.lineTo(320, 260); g.fill();
      g.fillStyle = "#e9e8d4"; g.beginPath(); g.moveTo(281, 188); g.lineTo(290, 175); g.lineTo(299, 190); g.lineTo(290, 186); g.fill();
      for (let i = 0; i < 5; i++) { g.fillStyle = "#24392c"; g.beginPath(); g.moveTo(250, 200 + i * 10); g.lineTo(226 - i * 5, 236 + i * 12); g.lineTo(274 + i * 5, 236 + i * 12); g.fill(); }
      g.fillRect(246, 290, 8, 16); g.restore(); g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.ellipse(250, H / 2, 58, 70, 0, 0, 7); g.stroke();
      g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
      fitText(g, "NORTHWIND FROST BANK", 650, 82, 46, 560, "900", "Georgia, 'DejaVu Serif', serif");
      g.fillStyle = "#4a5c4e"; fitText(g, "FICTIONAL NOTE · FOR FILM USE ONLY · NOT LEGAL TENDER", 650, 122, 15, 520, "700");
      g.fillStyle = ink; fitText(g, "TWENTY", 650, 300, 78, 420, "900", "Georgia, 'DejaVu Serif', serif");
      g.fillStyle = "#8b2f22"; fitText(g, "NF 04817263 A", 520, 196, 26, 220, "700", "'DejaVu Sans Mono', monospace"); fitText(g, "NF 04817263 A", 820, 370, 22, 200, "700", "'DejaVu Sans Mono', monospace");
      // seal
      g.fillStyle = amber; g.beginPath(); for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, rr = i % 2 ? 44 : 50; g.lineTo(830 + Math.cos(a) * rr, 210 + Math.sin(a) * rr); } g.fill();
      g.fillStyle = "#f1e3c4"; g.beginPath(); g.arc(830, 210, 34, 0, 7); g.fill(); g.fillStyle = amber; fitText(g, "NFB", 830, 212, 26, 54, "900");
      for (const [x, y] of [[80, 76], [W - 80, 76], [80, H - 76], [W - 80, H - 76]] as [number, number][]) { g.fillStyle = ink; fitText(g, "20", x, y, 58, 96, "900", "Georgia, serif"); }
      g.font = `italic 600 20px ${HAND}`; g.fillStyle = "#33463a"; g.fillText("E. Thornbury", 470, 380); g.fillText("A. Lindqvist", 830, 290);
    } else {
      rosette(g, W / 2, H / 2, 150, "rgba(47,74,58,0.45)", 11, 34); rosette(g, W / 2, H / 2, 90, "rgba(165,101,42,0.55)", 6, 20);
      // a frozen lake with pines, engraved
      g.save(); g.beginPath(); g.rect(310, 120, 404, 190); g.clip(); g.fillStyle = "#e6e7d2"; g.fillRect(310, 120, 404, 190);
      for (let y = 120; y < 310; y += 3) { g.strokeStyle = `rgba(47,74,58,${y < 230 ? 0.18 : 0.35})`; g.beginPath(); g.moveTo(310, y); g.lineTo(714, y + Math.sin(y) * 1.5); g.stroke(); }
      for (let i = 0; i < 14; i++) { const x = 320 + i * 30 + r() * 10, h = 40 + r() * 45; g.fillStyle = "#24392c"; g.beginPath(); g.moveTo(x, 232 - h); g.lineTo(x - 13, 232); g.lineTo(x + 13, 232); g.fill(); }
      g.restore(); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(310, 120, 404, 190);
      g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; fitText(g, "NORTHWIND FROST BANK", W / 2, 76, 34, 520, "900", "Georgia, serif");
      fitText(g, "TWENTY", W / 2, 352, 52, 300, "900", "Georgia, serif");
      for (const [x, y] of [[110, H / 2], [W - 110, H / 2]] as [number, number][]) fitText(g, "20", x, y, 120, 170, "900", "Georgia, serif");
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(60,50,30,${r() * 0.06})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1); }  // handling grime
  });
}
const NOTE_W = 0.156, NOTE_H = 0.066;
/** One fictional twenty (156 x 66 mm), front +z, centred. curl bends it along its length (m of sag), crumple adds creases. */
export function banknote(o: { seed?: number; curl?: number; crumple?: number } = {}) {
  const geo = new THREE.PlaneGeometry(NOTE_W, NOTE_H, 28, 8), p = geo.attributes.position, s = o.seed ?? 1;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = x / (NOTE_W / 2);
    const z = (o.curl ?? 0.006) * (k * k) + (o.crumple ?? 0.0015) * (fbm(x * 40 + s, y * 40, s, 3) - 0.5) * 2 + 0.002 * Math.sin(y * 70 + s); p.setZ(i, z); }
  geo.computeVertexNormals();
  const g = new THREE.Group(); const fm = std({ map: noteTex(false), roughness: 0.78, side: THREE.FrontSide });
  const bt = noteTex(true).clone(); bt.needsUpdate = true; bt.repeat.x = -1; bt.offset.x = 1; const bm = std({ map: bt, roughness: 0.78, side: THREE.BackSide });
  mesh(geo, fm, g); mesh(geo, bm, g); g.userData.noInk = true; return g;
}
/** n twenties fanned from the holding point (the group origin = between thumb and fingers, bills fan upward in +y) */
export function cashFan(n = 4, spread = 0.8) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const b = banknote({ seed: i * 3 + 1, curl: 0.004 + 0.003 * (i % 2), crumple: 0.0012 }); const piv = new THREE.Group(); piv.rotation.z = ((i / Math.max(1, n - 1)) - 0.5) * spread; piv.position.z = i * 0.0004; piv.add(b);
    b.rotation.z = Math.PI / 2; b.position.set(0, NOTE_W / 2 - 0.012, 0); g.add(piv); }
  grip(g, [0, 0, 0], [1, 0, 0]); g.userData.noInk = true; return g;
}
/** a strapped brick of n twenties (lying flat, base at y = 0) */
export function cashStack(n = 50) {
  const g = new THREE.Group(), T = 0.00011 * n;
  const edge = ctx2("wfx_noteedge", 64, 256, (c, W, H) => { for (let y = 0; y < H; y++) { const v = 205 + Math.floor(hash(y) * 35); c.fillStyle = `rgb(${v - 12},${v},${v - 20})`; c.fillRect(0, y, W, 1); } });
  const em = std({ map: edge, roughness: 0.9 }), ft = noteTex(false);
  const box = new THREE.BoxGeometry(NOTE_W, T, NOTE_H);
  const mats = [em, em, std({ map: ft, roughness: 0.8 }), em, em, em]; const b = mesh(box, mats, g, 0, T / 2, 0);
  // the top bill sits a hair above and slightly skewed, so it reads as paper not a block
  const top = banknote({ seed: 9, curl: 0.001, crumple: 0.0006 }); top.rotation.x = -Math.PI / 2; top.rotation.z = 0.03; top.position.set(0.002, T + 0.0006, -0.001); g.add(top);
  const band = ctx2("wfx_band", 512, 64, (c, W, H) => { c.fillStyle = "#c79a3b"; c.fillRect(0, 0, W, H); c.fillStyle = "#3b2a10"; c.textAlign = "center"; c.textBaseline = "middle"; fitText(c, "NFB  $1000  NFB", W / 2, H / 2, 40, 460, "900"); });
  mesh(new THREE.BoxGeometry(0.03, T + 0.0016, NOTE_H + 0.0016), [em, em, std({ map: band, roughness: 0.7 }), em, std({ map: band, roughness: 0.7 }), std({ map: band, roughness: 0.7 })], g, 0, T / 2, 0);
  b.userData.noInk = true; g.userData.noInk = true; return g;
}

// ---------------------------------------------------------------- invoice
/** RON'S GARAGE carbon-copy invoice, 10 x 15 cm, AIR CHECK $20 big enough to read on a phone in a close-up.
 *  Lies in the XY plane facing +z (rotate it onto a counter). */
export function invoiceSlip() {
  const tex = ctx2("wfx_invoice", 640, 960, (g, W, H) => {
    g.fillStyle = "#fbf3d2"; g.fillRect(0, 0, W, H); const r = rng(12);
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(150,130,80,${r() * 0.05})`; g.fillRect(r() * W, r() * H, 2, 1); }
    g.fillStyle = "#1f3a6b"; g.fillRect(0, 34, W, 120); g.fillStyle = "#fbf3d2"; g.textAlign = "center"; g.textBaseline = "middle";
    fitText(g, "RON'S GARAGE", W / 2, 80, 70, W - 60, "900"); fitText(g, "ONLY ONE FOR 80 MILES", W / 2, 130, 26, W - 80, "700");
    g.fillStyle = "#1f3a6b"; g.textAlign = "left"; g.font = `700 24px ${FONT}`; g.fillText("INVOICE  No. 0217", 34, 196); g.textAlign = "right"; g.fillText("DATE ____", W - 34, 196);
    g.strokeStyle = "#1f3a6b"; g.lineWidth = 2; for (let y = 230; y < 760; y += 54) { g.beginPath(); g.moveTo(30, y); g.lineTo(W - 30, y); g.stroke(); }
    g.beginPath(); g.moveTo(W - 170, 230); g.lineTo(W - 170, 760); g.stroke();
    g.textAlign = "left"; g.font = `700 20px ${FONT}`; g.fillText("DESCRIPTION", 38, 252); g.textAlign = "right"; g.fillText("AMOUNT", W - 38, 252);
    // handwritten (ball-point blue) line items, the big one readable from far away
    g.fillStyle = "#14246a"; g.textAlign = "left"; fitText(g, "AIR CHECK", 38, 330, 92, W - 226, "900", HAND);
    g.textAlign = "center"; fitText(g, "$20", W - 85, 330, 92, 136, "900", HAND);
    g.textAlign = "left"; g.font = `700 34px ${HAND}`; g.fillText("1 tire, Sheriff's", 44, 404); g.fillText("cruiser (front L)", 44, 458);
    g.font = `700 30px ${HAND}`; g.fillText("air: no charge", 44, 566); g.fillText("checking: $20", 44, 620);
    g.fillStyle = "#1f3a6b"; g.textAlign = "left"; g.font = `900 34px ${FONT}`; g.fillText("TOTAL", 40, 822);
    g.fillStyle = "#b0161c"; g.textAlign = "right"; fitText(g, "$20.00", W - 40, 822, 80, 300, "900", HAND);
    g.strokeStyle = "#b0161c"; g.lineWidth = 5; g.beginPath(); g.ellipse(W - 150, 822, 135, 52, -0.05, 0, 7); g.stroke();
    g.fillStyle = "#14246a"; g.font = `italic 700 34px ${HAND}`; g.textAlign = "left"; g.fillText("Ron", 50, 910); g.fillStyle = "#1f3a6b"; g.font = `600 16px ${FONT}`; g.fillText("THANK YOU - CUSTOMER COPY", 160, 912);
    // perforated top edge: transparent notches
    g.globalCompositeOperation = "destination-out"; for (let x = 0; x < W; x += 16) { g.beginPath(); g.arc(x + 8, 0, 6, 0, 7); g.fill(); }
  });
  const geo = new THREE.PlaneGeometry(0.1, 0.15, 12, 18), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.004 * Math.pow((y + 0.075) / 0.15, 3) + 0.0012 * Math.sin(x * 60) + (Math.abs(y - 0.02) < 0.004 ? -0.0008 : 0)); }
  geo.computeVertexNormals();
  const g = new THREE.Group(); mesh(geo, std({ map: tex, roughness: 0.85, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }), g); grip(g, [0.03, -0.06, 0], [0, 1, 0]); g.userData.noInk = true; return g;
}

// ---------------------------------------------------------------- evidence bag
/** Clear zip bag with a printed EVIDENCE panel (filled in by hand). The bag lies in XY facing +z, mouth at +y.
 *  Put the object in bag.userData.contents (a group at the bag's centre, between the two plastic sheets). */
export function evidenceBag(o: { w?: number; h?: number; puff?: number; item?: string } = {}) {
  const W = o.w ?? 0.22, H = o.h ?? 0.3, puff = o.puff ?? 0.012;
  const tex = ctx2("wfx_evid" + (o.item ?? ""), 512, 700, (g, TW, TH) => {
    g.clearRect(0, 0, TW, TH); g.fillStyle = "rgba(235,240,245,0.10)"; g.fillRect(0, 0, TW, TH);
    // zip + seal strip at the top
    g.fillStyle = "rgba(200,20,30,0.85)"; g.fillRect(0, 22, TW, 6); g.fillRect(0, 34, TW, 6); g.fillStyle = "rgba(240,240,240,0.6)"; g.fillRect(0, 50, TW, 18);
    g.fillStyle = "rgba(200,20,30,0.9)"; g.textAlign = "center"; g.textBaseline = "middle"; fitText(g, "EVIDENCE", TW / 2, 112, 80, TW - 60, "900");
    // printed white panel in the lower part with the red header
    const y0 = 420; g.fillStyle = "#f6f6f2"; g.fillRect(28, y0, TW - 56, TH - y0 - 30); g.fillStyle = "#c4141e"; g.fillRect(28, y0, TW - 56, 70);
    g.fillStyle = "#ffffff"; fitText(g, "EVIDENCE", TW / 2, y0 + 37, 56, TW - 100, "900");
    g.fillStyle = "#222"; g.textAlign = "left"; g.font = `700 19px ${FONT}`;
    const rows = ["CASE No.", "ITEM", "FOUND AT", "BY"], vals = ["26-1209", o.item ?? "TIRE GAUGE", "RON'S GARAGE", "SHERIFF DALE"];
    rows.forEach((s, i) => { const y = y0 + 110 + i * 46; g.fillStyle = "#222"; g.font = `700 19px ${FONT}`; g.fillText(s, 44, y); g.strokeStyle = "#555"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(150, y + 10); g.lineTo(TW - 44, y + 10); g.stroke();
      g.fillStyle = "#15206a"; g.font = `700 26px ${HAND}`; g.fillText(vals[i], 160, y + 2); });
  });
  const mk = (sign: number) => { const geo = new THREE.PlaneGeometry(W, H, 22, 30), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = x / W + 0.5, v = y / H + 0.5;
      const bulge = puff * Math.pow(Math.sin(Math.PI * u), 0.6) * Math.pow(Math.sin(Math.PI * cl(v * 1.04)), 0.6) * (v > 0.93 ? 0.3 : 1);
      const cr = 0.0018 * (fbm(x * 30, y * 30, sign * 3, 3) - 0.5) * 2 + 0.0008 * Math.sin(x * 140 + y * 60); p.setZ(i, sign * (bulge + cr * (v > 0.05 && v < 0.95 ? 1 : 0.2))); }
    geo.computeVertexNormals(); return geo; };
  const plastic = (front: boolean) => { const m = phys({ map: front ? tex : null, color: front ? "#ffffff" : "#e8eef4", transparent: true, opacity: front ? 1 : 0.14, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08,
    envMapIntensity: 1.6, side: front ? THREE.FrontSide : THREE.BackSide, depthWrite: false });
    // keep the plastic's reflections even where it is see-through
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `#include <opaque_fragment>
      gl_FragColor.a = clamp(gl_FragColor.a + dot(reflectedLight.indirectSpecular + reflectedLight.directSpecular, vec3(0.3333)) * 1.6, 0.0, 1.0);`); };
    m.customProgramCacheKey = () => "wfxplastic"; return m; };
  const g = new THREE.Group(), contents = new THREE.Group(); g.add(contents);
  const back = mesh(mk(-1), plastic(false), g, 0, 0, 0, false); back.renderOrder = 3;
  const front = mesh(mk(1), plastic(true), g, 0, 0, 0, false); front.renderOrder = 4;
  g.userData.contents = contents; grip(g, [0, H * 0.42, 0], [1, 0, 0]); g.userData.noInk = true; return g;
}

// ---------------------------------------------------------------- frost shader for props (bike pump)
const FROST_N = `float wfxH(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float wfxN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wfxH(i), wfxH(i + vec3(1,0,0)), f.x), mix(wfxH(i + vec3(0,1,0)), wfxH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(wfxH(i + vec3(0,0,1)), wfxH(i + vec3(1,0,1)), f.x), mix(wfxH(i + vec3(0,1,1)), wfxH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float wfxF(vec3 p){ return 0.5 * wfxN(p) + 0.25 * wfxN(p * 2.1) + 0.125 * wfxN(p * 4.3) + 0.0625 * wfxN(p * 8.7); }`;
/** Add growing hoarfrost to a material (cloned). k uniform 0..1. Returns { mat, U }. */
function frostify(src: THREE.MeshStandardMaterial, U: { uFrost: THREE.IUniform }) {
  const m = src.clone();
  m.onBeforeCompile = (sh) => { sh.uniforms.uFrost = U.uFrost;
    sh.vertexShader = "varying vec3 vFP;\nvarying vec3 vFN;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvFP = position; vFN = normal;");
    sh.fragmentShader = "uniform float uFrost;\nvarying vec3 vFP;\nvarying vec3 vFN;\n" + FROST_N + "\n" + sh.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        float fn = wfxF(vFP * 38.0), fine = wfxN(vFP * 420.0); float up = 0.5 + 0.5 * normalize(vFN).y;
        float fm = smoothstep(uFrost * 1.25 - 0.08, uFrost * 1.25 + 0.06, 1.0 - fn + (1.0 - up) * 0.15 - 0.1); fm = 1.0 - fm; fm *= step(0.001, uFrost);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.97) * (0.85 + 0.25 * fine), clamp(fm * (0.75 + 0.25 * fine), 0.0, 1.0));`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.55, fm);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.0, fm);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal + fm * 0.35 * (vec3(wfxN(vFP * 300.0), wfxN(vFP * 300.0 + 7.0), 0.0) - 0.5));")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += fm * step(0.93, wfxH(floor(vFP * 900.0))) * vec3(0.5);");
  };
  m.customProgramCacheKey = () => "wfxfrost"; m.userData.noInk = true; return m;
}
const SHELL_FS = `uniform float uFrost; varying vec3 vFP;
${FROST_N}
void main(){ float fn = wfxF(vFP * 38.0); float fm = 1.0 - smoothstep(uFrost * 1.25 - 0.08, uFrost * 1.25 + 0.06, 1.0 - fn - 0.1);
  float c = wfxN(vFP * 260.0); float a = fm * smoothstep(0.45, 0.75, c) * smoothstep(0.35, 0.9, uFrost); if (a < 0.4) discard;
  gl_FragColor = vec4(vec3(0.93, 0.96, 1.0) * (0.75 + 0.35 * c), 1.0); }`;
export type Pump = THREE.Group & { setFrost(k: number): void; frost: number };
/** The Poly Haven floor pump (CC0, 58 cm, handle along x at the top, base at y = 0) with setFrost(k): k 0 = clean,
 *  0.5 = patchy white frost, 1 = frosted solid (crystal shell, icicles under the handle). */
export function bikePump(): Pump {
  const g = new THREE.Group() as Pump, src = models.get("winter/tire_pump"), U = { uFrost: { value: 0 } };
  const ice = new THREE.Group(); g.add(ice);
  if (src) { const c = src.clone(true); g.add(c);
    const ms: THREE.Mesh[] = []; c.traverse((ob) => { if ((ob as THREE.Mesh).isMesh) ms.push(ob as THREE.Mesh); });
    ms.forEach((m) => { m.material = frostify(m.material as THREE.MeshStandardMaterial, U);
      // hoarfrost shell: the same surface pushed out 1.5 mm, cut into crystals where the frost is
      const sm = new THREE.ShaderMaterial({ uniforms: U, fragmentShader: SHELL_FS,
        vertexShader: "uniform float uFrost; varying vec3 vFP; void main(){ vFP = position; vec3 p = position + normal * 0.0016 * smoothstep(0.3, 1.0, uFrost); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }" });
      sm.userData.noInk = true; const sh = new THREE.Mesh(m.geometry, sm); sh.userData.noInk = true; sh.castShadow = false; sh.receiveShadow = false; m.add(sh); });
  }
  // icicles hanging from the handle's underside
  const r = rng(8), M = iceMat();
  for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * 0.22, l = 0.012 + r() * 0.035; const ic = mesh(icicleGeo(l, 0.0022 + l * 0.05, i), M, ice, x, 0.565, (r() - 0.5) * 0.02, false); ic.userData.k = 0.55 + r() * 0.4; }
  g.frost = 0;
  g.setFrost = (k: number) => { g.frost = k; U.uFrost.value = k; ice.children.forEach((c) => { const s = sst(c.userData.k as number, (c.userData.k as number) + 0.15, k); c.visible = s > 0.01; c.scale.set(1, Math.max(0.01, s), 1); }); };
  g.setFrost(0); grip(g, [0.08, 0.58, 0], [1, 0, 0]); g.userData.noInk = true; return g;
}

// ---------------------------------------------------------------- spray bottle + foam
export type Spray = THREE.Group & { update(t: number, cam?: THREE.Camera): void; nozzle: THREE.Vector3 };
/** Trigger spray bottle of soapy water (translucent bottle, liquid with a foam head, masking-tape label "SOAPY H2O").
 *  Nozzle points +z; base at y = 0. The trigger squeezes at each time in `spray` and a mist puffs out. */
export function sprayBottle(o: { spray?: number[]; seed?: number } = {}): Spray {
  const g = new THREE.Group() as Spray, times = o.spray ?? [];
  const bottle = phys({ color: "#eef4f7", roughness: 0.35, transparent: true, opacity: 0.42, clearcoat: 0.6, envMapIntensity: 1.2, depthWrite: false });
  const prof: [number, number][] = [[0, 0], [0.036, 0], [0.04, 0.003], [0.041, 0.01], [0.041, 0.13], [0.039, 0.15], [0.03, 0.172], [0.017, 0.182], [0.0145, 0.184], [0.0145, 0.198]];
  const b = mesh(latheY(prof, 48), bottle, g, 0, 0, 0, true); b.renderOrder = 3;
  const liq = phys({ color: "#bfe2f2", roughness: 0.05, transparent: true, opacity: 0.55, envMapIntensity: 1.0, depthWrite: false });
  const lq = mesh(latheY([[0, 0.003], [0.037, 0.003], [0.039, 0.01], [0.039, 0.098], [0, 0.098]], 40), liq, g, 0, 0, 0, false); lq.renderOrder = 2;
  const foam = mesh(latheY([[0.0389, 0.098], [0.0389, 0.104], [0.03, 0.106], [0, 0.106]], 40), std({ color: "#f7fbff", roughness: 0.9, transparent: true, opacity: 0.85 }), g, 0, 0, 0, false); foam.renderOrder = 2;
  mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.19, 8), std({ color: "#ffffff", transparent: true, opacity: 0.5, roughness: 0.2 }), g, 0.004, 0.1, 0, false);  // dip tube
  // screw collar with ribs
  const head = std({ color: "#2f6f3e", roughness: 0.45 }), white = std({ color: "#f2f2ee", roughness: 0.4 });
  const col = latheY([[0.0172, 0.188], [0.0172, 0.212], [0.016, 0.214]], 48), cp = col.attributes.position, vv = new THREE.Vector3();
  for (let i = 0; i < cp.count; i++) { vv.fromBufferAttribute(cp, i); const a = Math.atan2(vv.z, vv.x), k = 1 + 0.04 * Math.max(0, Math.sin(a * 30)); cp.setXYZ(i, vv.x * k, vv.y, vv.z * k); } col.computeVertexNormals();
  mesh(col, head, g);
  // trigger head: side-profile extrusion (shroud), nozzle, trigger lever on a pivot
  const hs = new THREE.Shape(); hs.moveTo(-0.02, 0.212); hs.lineTo(-0.024, 0.246); hs.quadraticCurveTo(-0.02, 0.262, 0.0, 0.262); hs.lineTo(0.05, 0.257); hs.lineTo(0.056, 0.248); hs.lineTo(0.05, 0.238); hs.lineTo(0.022, 0.236); hs.lineTo(0.016, 0.212); hs.lineTo(-0.02, 0.212);
  const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 3, curveSegments: 12 }); hg.translate(0, 0, -0.014); hg.rotateY(-Math.PI / 2);
  mesh(hg, white, g);
  const nz = mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.012, 6).rotateX(Math.PI / 2), head, g, 0, 0.2475, 0.062);
  mesh(new THREE.CircleGeometry(0.0008, 8), std({ color: "#000" }), g, 0, 0.2475, 0.0681, false);
  const pivot = new THREE.Group(); pivot.position.set(0, 0.236, 0.03); g.add(pivot);
  const ts = new THREE.Shape(); ts.moveTo(0, 0); ts.quadraticCurveTo(0.016, -0.02, 0.012, -0.055); ts.lineTo(0.004, -0.056); ts.quadraticCurveTo(0.006, -0.022, -0.006, -0.002); ts.lineTo(0, 0);
  const tg = new THREE.ExtrudeGeometry(ts, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }); tg.translate(0, 0, -0.01); tg.rotateY(-Math.PI / 2);
  const trig = mesh(tg, white, pivot);
  // masking-tape label, written in marker
  const tape = ctx2("wfx_soaptape", 512, 128, (c, W, H) => { c.fillStyle = "#e9dcb2"; c.fillRect(0, 0, W, H); const r = rng(4); for (let i = 0; i < 800; i++) { c.fillStyle = `rgba(120,100,60,${r() * 0.1})`; c.fillRect(r() * W, r() * H, 3, 1); }
    c.fillStyle = "#111"; c.textAlign = "center"; c.textBaseline = "middle"; fitText(c, "SOAPY H2O", W / 2, H / 2 + 4, 84, W - 40, "900", HAND);
    c.globalCompositeOperation = "destination-out"; for (let y = 0; y < H; y += 6) { c.fillRect(0, y, 2 + r() * 6, 6); c.fillRect(W - 2 - r() * 6, y, 8, 6); } });
  const tl = mesh(new THREE.CylinderGeometry(0.0412, 0.0412, 0.034, 40, 1, true, -0.9, 1.8), std({ map: tape, roughness: 0.85, transparent: true, alphaTest: 0.5 }), g, 0, 0.075, 0, false);
  tl.rotation.y = 0; tl.renderOrder = 4;
  g.nozzle = new THREE.Vector3(0, 0.2475, 0.07);
  const ms = mist(() => g.nozzle.clone(), [0, 0, 1], times.length ? times : [-99], { seed: o.seed ?? 3 }); g.add(ms.obj);
  g.update = (t: number, cam?: THREE.Camera) => { let sq = 0; for (const s of times) { const a = t - s; if (a > -0.08 && a < 0.25) sq = Math.max(sq, a < 0 ? 1 + a / 0.08 : 1 - sst(0.05, 0.25, a)); }
    pivot.rotation.x = 0; trig.rotation.x = -0.32 * sq; ms.update(t, cam); };
  void nz; grip(g, [0, 0.215, -0.01], [1, 0, 0]); g.userData.noInk = true; return g;
}
export type Foam = THREE.Group & { update(t: number): void };
/** Soapy foam sprayed onto a surface (local XY plane facing +z; e.g. a tire sidewall), with a wet sheen and drips that
 *  run down (-y) and stop. `at` = spray times. No bubbles grow afterwards (no leak): they only settle and pop. */
export function soapFoam(o: { w?: number; h?: number; at?: number[]; curve?: number; seed?: number } = {}): Foam {
  const W = o.w ?? 0.16, Hh = o.h ?? 0.1, at = o.at ?? [0], r = rng(o.seed ?? 6), g = new THREE.Group() as Foam, R = o.curve ?? 0;
  const bend = (x: number, y: number, z: number) => (R > 0 ? new THREE.Vector3(Math.sin(x / R) * (R + z), y, Math.cos(x / R) * (R + z) - R) : new THREE.Vector3(x, y, z));
  // wet sheen decal
  const wetT = ctx2("wfx_wet" + (o.seed ?? 6), 256, 256, (c, TW, TH) => { const rr = rng(21); for (let i = 0; i < 40; i++) { const x = TW * (0.2 + rr() * 0.6), y = TH * (0.25 + rr() * 0.4), s = 20 + rr() * 50; const gr = c.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, TW, TH); } }, false);
  const wg = new THREE.PlaneGeometry(W * 1.3, Hh * 1.6, 16, 10), wp = wg.attributes.position; for (let i = 0; i < wp.count; i++) { const q = bend(wp.getX(i), wp.getY(i), 0.0004); wp.setXYZ(i, q.x, q.y, q.z); } wg.computeVertexNormals();
  const wetM = phys({ color: "#0a0a0b", roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, alphaMap: wetT, opacity: 0, depthWrite: false, envMapIntensity: 1.8 });
  const wet = mesh(wg, wetM, g, 0, 0, 0, false); wet.renderOrder = 3;
  // foam film: a lacy white layer of tiny cells where the spray landed
  const filmT = ctx2("wfx_foamfilm" + (o.seed ?? 6), 512, 384, (c, TW, TH) => { const rr = rng(33); c.clearRect(0, 0, TW, TH);
    for (let i = 0; i < 2600; i++) { const x = rr() * TW, y = rr() * TH, u = x / TW - 0.5, v = y / TH - 0.5, d = fbm(u * 6 + 3, v * 6, 1.5, 3) - Math.hypot(u * 1.1, v * 1.3) * 1.15;
      if (d < -0.05) continue; const rad = 1.5 + rr() * rr() * 7; c.strokeStyle = `rgba(255,255,255,${0.35 + rr() * 0.5})`; c.lineWidth = 1 + rr(); c.beginPath(); c.arc(x, y, rad, 0, 7); c.stroke();
      if (rr() < 0.4) { c.fillStyle = `rgba(255,255,255,${0.15 + rr() * 0.3})`; c.fill(); } } }, false);
  const fg = new THREE.PlaneGeometry(W, Hh, 16, 10), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const q = bend(fp.getX(i), fp.getY(i), 0.0008); fp.setXYZ(i, q.x, q.y, q.z); } fg.computeVertexNormals();
  const filmM = std({ color: "#ffffff", map: filmT, transparent: true, opacity: 0, roughness: 0.25, depthWrite: false, envMapIntensity: 1.4 }); const film = mesh(fg, filmM, g, 0, 0, 0, false); film.renderOrder = 4;
  // bubbles: instanced, mostly tiny, clustered where the spray hit
  const N = 1100, bubM = phys({ color: "#f6faff", roughness: 0.04, transparent: true, opacity: 0.5, iridescence: 1, iridescenceIOR: 1.33, iridescenceThicknessRange: [180, 520], clearcoat: 1, envMapIntensity: 2.4, depthWrite: false });
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), bubM, N); inst.userData.noInk = true; inst.castShadow = false; inst.receiveShadow = true; inst.renderOrder = 5; g.add(inst);
  const bubs: { p: THREE.Vector3; s: number; t0: number; pop: number }[] = [];
  while (bubs.length < N) { const x = (r() - 0.5) * W, y = (r() - 0.5) * Hh, d = fbm((x / W) * 6 + 3, (y / Hh) * 6, 1.5, 3) - Math.hypot(x / W * 1.1, y / Hh * 1.3) * 1.15; if (d < -0.02 && r() > 0.03) continue;
    const s = 0.00025 + Math.pow(r(), 4) * 0.0024; bubs.push({ p: bend(x, y, s * 0.5 + 0.0008), s, t0: at[Math.floor(r() * at.length)] + 0.03 + r() * 0.12, pop: 1.6 + r() * 7 }); }
  // drips: a drop that slides down then stops, with a glossy trail behind it
  const drips: { m: THREE.Mesh; trail: THREE.Mesh; x: number; y0: number; t0: number; L: number }[] = [];
  const dropM = phys({ color: "#eef6ff", roughness: 0.03, transparent: true, opacity: 0.85, clearcoat: 1, envMapIntensity: 2 });
  const trailM = phys({ color: "#101012", roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.6, envMapIntensity: 1.8, depthWrite: false });
  for (let i = 0; i < 6; i++) { const x = (r() - 0.5) * W * 0.8, y0 = -Hh * (0.1 + r() * 0.3); const dg = new THREE.SphereGeometry(1, 12, 10); dg.scale(0.0026, 0.0042, 0.0016);
    const m = mesh(dg, dropM, g, 0, 0, 0, false); const tr = mesh(new THREE.PlaneGeometry(0.0034, 1), trailM, g, 0, 0, 0, false); tr.renderOrder = 3;
    drips.push({ m, trail: tr, x, y0, t0: at[i % at.length] + 0.35 + r() * 0.5, L: Hh * (0.35 + r() * 0.6) }); }
  const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  g.update = (t: number) => {
    const first = Math.min(...at); wetM.opacity = 0.55 * sst(first, first + 0.15, t); filmM.opacity = 0.9 * sst(first, first + 0.12, t) * (1 - 0.35 * sst(first + 1, first + 4, t));
    bubs.forEach((b, i) => { const a = t - b.t0; let k = a < 0 ? 0 : sst(0, 0.1, a) * (1 - sst(b.pop, b.pop + 0.08, a)) * (1 - 0.15 * sst(0.3, 2.5, a)); k = Math.max(k, 0.00001);
      sc.setScalar(b.s * k); M4.compose(b.p, q, sc); inst.setMatrixAt(i, M4); }); inst.instanceMatrix.needsUpdate = true;
    for (const d of drips) { const a = t - d.t0, vis = a >= 0; d.m.visible = d.trail.visible = vis; if (!vis) continue;
      const s = d.L * (1 - Math.exp(-a * 1.1)) ; const y = d.y0 - s; const p = bend(d.x, y, 0.0012); d.m.position.copy(p);
      const p0 = bend(d.x, d.y0, 0.0006); d.trail.position.copy(p0).lerp(p, 0.5); d.trail.scale.set(1, Math.max(0.0001, s), 1); d.trail.rotation.y = R > 0 ? d.x / R : 0; }
  };
  g.update(-1); g.userData.noInk = true; return g;
}

// ---------------------------------------------------------------- metal detector
export type Detector = THREE.Group & { setAlert(k: number): void; update(t: number): void };
/** Poly Haven metal detector (CC0) laid out with the coil at -z, shaft along z, the arm cuff / handle near +z.
 *  setAlert(k): 0 = quiet (green LED), 1 = shrieking (red LED flashing, the coil buzzes). Grip at the handle. */
export function metalDetector(): Detector {
  const g = new THREE.Group() as Detector, holder = new THREE.Group(); g.add(holder); const src = models.get("winter/m/metal_detector");
  if (src) { const c = src.clone(true); c.traverse((ob) => { if (ob.name === "metal_detector") ob.quaternion.identity(); }); holder.add(c); }
  // the model is authored lying along x (coil at -x); turn it so the coil is at -z and the shaft runs along +z
  holder.rotation.set(0, -Math.PI / 2, 0);
  const led = mesh(new THREE.SphereGeometry(0.0045, 12, 8), std({ color: "#1b3", emissive: new THREE.Color("#2f2"), emissiveIntensity: 2 }), g, 0, 0.09, 0.2, false);
  let alert = 0; g.setAlert = (k: number) => { alert = k; };
  g.update = (t: number) => { const flash = alert > 0.5 ? (Math.sin(t * 40) > 0 ? 1 : 0.15) : 1; const lm = led.material as THREE.MeshStandardMaterial;
    lm.color.set(alert > 0.5 ? "#f22" : "#2c4"); lm.emissive.set(alert > 0.5 ? "#ff2a1a" : "#22ff44"); lm.emissiveIntensity = 3 * flash;
    const a = 0.0025 * alert; holder.position.set(Math.sin(t * 97) * a, Math.sin(t * 131) * a * 0.6, 0); holder.rotation.z = Math.sin(t * 83) * a * 2; };
  grip(g, [0, 0.06, 0.25], [1, 0, 0]); g.userData.led = led; g.userData.noInk = true; return g;
}

// ---------------------------------------------------------------- valve stem + SEALED tape
export type Valve = THREE.Group & { setWrap(k: number): void };
/** Snap-in valve stem (base at the origin, sticking out along +y) with its cap, and a strip of tape wrapped round the
 *  cap pinched into a flag reading SEALED. setWrap(k): 0 = no tape, 0..0.6 the tape wraps round, 0.6..1 the flag forms. */
export function valveSeal(): Valve {
  const g = new THREE.Group() as Valve;
  const rubber = std({ color: "#121213", roughness: 0.7 }), brass = std({ color: "#b8a27a", metalness: 1, roughness: 0.3 }), cap = std({ color: "#141416", roughness: 0.35 });
  mesh(latheY([[0, -0.002], [0.0075, -0.002], [0.0078, 0.0015], [0.0062, 0.004], [0.0058, 0.012], [0.0047, 0.026], [0.0043, 0.03], [0, 0.03]], 32), rubber, g);
  const th = latheY(Array.from({ length: 14 }, (_, i) => [0.0037 + (i % 2) * 0.00035, 0.03 + i * 0.0006] as [number, number]), 24); mesh(th, brass, g);
  const cg = latheY([[0.0044, 0.031], [0.0046, 0.032], [0.0046, 0.0415], [0.0042, 0.0425], [0, 0.0428]], 36), cp = cg.attributes.position, vv = new THREE.Vector3();
  for (let i = 0; i < cp.count; i++) { vv.fromBufferAttribute(cp, i); if (vv.y > 0.0315 && vv.y < 0.0412) { const a = Math.atan2(vv.z, vv.x), k = 1 + 0.085 * Math.pow(Math.max(0, Math.sin(a * 18)), 0.5); cp.setXYZ(i, vv.x * k, vv.y, vv.z * k); } } cg.computeVertexNormals();
  mesh(cg, cap, g);
  const tapeT = ctx2("wfx_sealed", 512, 256, (c, W, H) => { c.fillStyle = "#f3efe0"; c.fillRect(0, 0, W, H); const r = rng(2); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(140,120,80,${r() * 0.08})`; c.fillRect(r() * W, r() * H, 3, 1); }
    c.fillStyle = "#c0101a"; c.textAlign = "center"; c.textBaseline = "middle"; fitText(c, "SEALED", W / 2, H / 2 + 6, 150, W - 30, "900");
    c.fillStyle = "#222"; c.font = `700 22px ${HAND}`; c.fillText("- Ron", W - 70, H - 26); });
  const tm = std({ map: tapeT, roughness: 0.8, side: THREE.DoubleSide });
  const plainT = ctx2("wfx_tapeplain", 256, 64, (c, W, H) => { c.fillStyle = "#efe8d2"; c.fillRect(0, 0, W, H); const r = rng(6); for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(130,110,70,${r() * 0.1})`; c.fillRect(r() * W, r() * H, 4, 1); }
    c.fillStyle = "#c0101a"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 30px ${FONT}`; c.fillText("SEALED  SEALED", W / 2, H / 2 + 2);
    c.globalCompositeOperation = "destination-out"; for (let x = 0; x < W; x += 5) { c.fillRect(x, 0, 5, r() * 3); c.fillRect(x, H - r() * 3, 5, 3); } });
  const band = mesh(new THREE.CylinderGeometry(0.0053, 0.0053, 0.0072, 40, 1, true, 0, Math.PI * 2), std({ map: plainT, roughness: 0.75, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }), g, 0, 0.0372, 0, false);
  const flag = new THREE.Group(); flag.position.set(0.005, 0.0375, 0); g.add(flag);
  const fg = new THREE.PlaneGeometry(0.03, 0.014, 10, 2), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const x = fp.getX(i); fp.setZ(i, 0.0008 * Math.sin(x * 300)); } fg.translate(0.015, 0, 0); fg.computeVertexNormals();
  const fl = mesh(fg, tm, flag, 0, 0, 0, true);
  g.setWrap = (k: number) => { band.visible = k > 0.01; band.geometry.dispose(); band.geometry = new THREE.CylinderGeometry(0.0053, 0.0053, 0.0072, 40, 1, true, Math.PI / 2, Math.PI * 2 * cl(k / 0.6) + 0.001);
    const f = sst(0.6, 1, k); flag.visible = f > 0.01; flag.scale.set(Math.max(0.01, f), 1, 1); fl.rotation.y = 0; };
  g.setWrap(1); g.userData.noInk = true; return g;
}

// ---------------------------------------------------------------- sun-visor photos + red string
function photoTex(kind: "tire" | "tire2" | "tire3" | "ron" | "sketch") {
  return ctx2("wfx_ph_" + kind, 440, kind === "sketch" ? 560 : 530, (g, W, H) => {
    const r = rng(kind.length * 7 + kind.charCodeAt(kind.length - 1));
    if (kind === "sketch") {   // pencil sketch on lined notepaper: hooded figure with a knife under a crescent moon
      g.fillStyle = "#f7f5ee"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(90,130,200,0.45)"; g.lineWidth = 1.5; for (let y = 60; y < H; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.strokeStyle = "rgba(210,60,60,0.5)"; g.beginPath(); g.moveTo(48, 0); g.lineTo(48, H); g.stroke();
      const pencil = (pts: [number, number][], w = 3, a = 0.8) => { for (let k = 0; k < 2; k++) { g.strokeStyle = `rgba(40,40,46,${a * (k ? 0.5 : 1)})`; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => { const jx = x + (r() - 0.5) * 3, jy = y + (r() - 0.5) * 3; i ? g.lineTo(jx, jy) : g.moveTo(jx, jy); }); g.stroke(); } };
      // moon
      g.fillStyle = "rgba(40,40,46,0.15)"; g.beginPath(); g.arc(330, 110, 50, 0, 7); g.fill(); g.fillStyle = "#f7f5ee"; g.beginPath(); g.arc(352, 96, 46, 0, 7); g.fill();
      pencil(Array.from({ length: 30 }, (_, i) => { const a = 1.2 + (i / 29) * 4.0; return [330 + Math.cos(a) * 50, 110 + Math.sin(a) * 50] as [number, number]; }), 3);
      // hood + cloak
      pencil([[220, 170], [180, 200], [165, 270], [150, 420], [140, 500], [300, 500], [290, 420], [275, 270], [262, 200], [220, 170]], 4);
      g.fillStyle = "rgba(30,30,36,0.85)"; g.beginPath(); g.ellipse(220, 238, 30, 38, 0, 0, 7); g.fill();
      for (let i = 0; i < 70; i++) { const y = 280 + r() * 210, x = 165 + r() * 115; g.strokeStyle = "rgba(40,40,46,0.25)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y + 18); g.stroke(); }
      pencil([[285, 330], [330, 300], [350, 296]], 4); pencil([[338, 300], [395, 262], [402, 268], [346, 306]], 3); // arm + knife
      g.fillStyle = "rgba(60,60,70,0.5)"; g.beginPath(); g.moveTo(340, 300); g.lineTo(398, 264); g.lineTo(346, 305); g.fill();
      g.fillStyle = "#222"; g.font = `700 38px ${HAND}`; g.fillText("WHO??", 70, 545);
      return;
    }
    // instant-photo print: white border, image area
    g.fillStyle = "#f4f2ec"; g.fillRect(0, 0, W, H); const ix = 26, iy = 26, iw = W - 52, ih = iw;
    g.save(); g.beginPath(); g.rect(ix, iy, iw, ih); g.clip();
    if (kind === "ron") {
      const bg = g.createLinearGradient(0, iy, 0, iy + ih); bg.addColorStop(0, "#7e8a96"); bg.addColorStop(1, "#4a4f57"); g.fillStyle = bg; g.fillRect(ix, iy, iw, ih);
      for (let y = iy; y < iy + ih * 0.7; y += 14) { g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(ix, y, iw, 6); }   // roll-up door slats
      g.fillStyle = "#c8b46a"; g.fillRect(ix, iy + 10, iw, 40); g.fillStyle = "#3a2a12"; g.textAlign = "center"; g.textBaseline = "middle"; fitText(g, "RON'S GARAGE", ix + iw / 2, iy + 31, 30, iw - 30, "900");
      const im = imgs.get("winter/cast/ron.png"); if (im) g.drawImage(im, 150, 120, 600, 760, ix + 30, iy + 60, iw - 60, (iw - 60) * 760 / 600);
      g.fillStyle = "rgba(255,240,200,0.12)"; g.fillRect(ix, iy, iw, ih);
    } else {
      // tire close-up shot with a flash: slushy snow, a rounded rubber sidewall with moulded lettering, an alloy rim
      const sn = g.createLinearGradient(0, iy, 0, iy + ih); sn.addColorStop(0, "#9aa3ad"); sn.addColorStop(1, "#e4e8ec"); g.fillStyle = sn; g.fillRect(ix, iy, iw, ih);
      for (let i = 0; i < 900; i++) { const x = ix + r() * iw, y = iy + r() * ih; g.fillStyle = `rgba(${r() < 0.5 ? "90,96,104" : "255,255,255"},${0.08 + r() * 0.15})`; g.beginPath(); g.ellipse(x, y, 2 + r() * 6, 1 + r() * 3, r() * 3, 0, 7); g.fill(); }
      const cx = ix + iw * (kind === "tire2" ? 0.44 : 0.54), cy = iy + ih * (kind === "tire3" ? 0.46 : 0.5), R = iw * 0.47;
      g.fillStyle = "rgba(20,22,26,0.45)"; g.beginPath(); g.ellipse(cx + 14, cy + R * 0.92, R * 1.05, R * 0.2, 0, 0, 7); g.fill();
      const sw = g.createRadialGradient(cx - R * 0.15, cy - R * 0.2, R * 0.55, cx, cy, R); sw.addColorStop(0, "#26282c"); sw.addColorStop(0.55, "#2f3236"); sw.addColorStop(0.8, "#1c1d20"); sw.addColorStop(1, "#0d0e10");
      g.fillStyle = sw; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      g.save(); g.translate(cx, cy); g.fillStyle = "rgba(170,175,182,0.55)"; g.font = `800 ${Math.round(R * 0.11)}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
      const lab = "NORDTRAK  ALL SEASON  205/55 R16  ", rr0 = R * 0.79; for (let i = 0; i < lab.length; i++) { const ang = -2.4 + i * 0.105; g.save(); g.rotate(ang); g.translate(0, -rr0); g.fillText(lab[i], 0, 0); g.restore(); } g.restore();
      const rm = g.createLinearGradient(cx - R * 0.6, cy - R * 0.6, cx + R * 0.6, cy + R * 0.6); rm.addColorStop(0, "#f2f4f6"); rm.addColorStop(0.45, "#a9afb6"); rm.addColorStop(0.7, "#d9dde1"); rm.addColorStop(1, "#6d737a");
      g.fillStyle = rm; g.beginPath(); g.arc(cx, cy, R * 0.6, 0, 7); g.fill(); g.fillStyle = "#24272b"; g.beginPath(); g.arc(cx, cy, R * 0.54, 0, 7); g.fill();
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; g.save(); g.translate(cx, cy); g.rotate(a); const sp = g.createLinearGradient(-R * 0.08, 0, R * 0.08, 0); sp.addColorStop(0, "#7c838a"); sp.addColorStop(0.5, "#eef0f2"); sp.addColorStop(1, "#8d949b");
        g.fillStyle = sp; g.beginPath(); g.moveTo(-R * 0.06, -R * 0.12); g.lineTo(-R * 0.1, -R * 0.55); g.lineTo(R * 0.1, -R * 0.55); g.lineTo(R * 0.06, -R * 0.12); g.fill(); g.restore(); }
      const hub = g.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, R * 0.15); hub.addColorStop(0, "#f8f9fa"); hub.addColorStop(1, "#596067"); g.fillStyle = hub; g.beginPath(); g.arc(cx, cy, R * 0.15, 0, 7); g.fill();
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.fillStyle = "#30343a"; g.beginPath(); g.arc(cx + Math.cos(a) * R * 0.09, cy + Math.sin(a) * R * 0.09, R * 0.018, 0, 7); g.fill(); }
      g.fillStyle = "rgba(235,240,245,0.85)"; for (let i = 0; i < 24; i++) { const a = Math.PI * (0.15 + r() * 0.7); g.beginPath(); g.ellipse(cx + Math.cos(a) * R * 0.97, cy + Math.sin(a) * R * 0.97, 6 + r() * 10, 3 + r() * 4, a, 0, 7); g.fill(); }  // slush on the bottom
      const fl = g.createRadialGradient(ix + iw * 0.42, iy + ih * 0.4, 0, ix + iw * 0.5, iy + ih * 0.5, iw * 0.75); fl.addColorStop(0, "rgba(255,255,255,0.22)"); fl.addColorStop(0.6, "rgba(0,0,0,0)"); fl.addColorStop(1, "rgba(0,0,0,0.45)"); g.fillStyle = fl; g.fillRect(ix, iy, iw, ih);
      for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${r() * 0.06})`; g.fillRect(ix + r() * iw, iy + r() * ih, 1, 1); }
      g.strokeStyle = "#d1121c"; g.lineWidth = 7; g.beginPath(); g.ellipse(cx + R * 0.66, cy + R * 0.28, 44, 32, 0.3, 0, 7); g.stroke();
    g.restore();
    }
    g.fillStyle = "#1a1a1a"; g.textAlign = "center"; g.font = `700 40px ${HAND}`;
    g.fillText(kind === "ron" ? "RON??" : kind === "tire" ? "#1 Main St" : kind === "tire2" ? "#2 Elm" : "#3 lot", W / 2, H - 46);
  });
}
export type Visor = THREE.Group & { update(t: number): void };
/** Dale's sun-visor evidence board, laid on the visor's underside (local XY plane, facing +z, about 34 x 16 cm):
 *  three tire photos, the hooded-figure sketch, Ron's photo, red string between pushpins, two elastic straps.
 *  At pinAt a pushpin stabs into Ron's photo (the photo dents and wobbles). visor: true adds a fabric visor board. */
export function visorPhotos(o: { pinAt?: number; visor?: boolean } = {}): Visor {
  const g = new THREE.Group() as Visor, pinAt = o.pinAt ?? 1;
  if (o.visor !== false) { const vt = ctx2("wfx_visorfab", 256, 256, (c, W, H) => { c.fillStyle = "#8c8a86"; c.fillRect(0, 0, W, H); const r = rng(5); for (let i = 0; i < 6000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? "40,40,40" : "220,220,215"},${r() * 0.12})`; c.fillRect(r() * W, r() * H, 1, 1); } });
    const vg = new RoundedBoxGeometry(0.36, 0.17, 0.022, 4, 0.01); mesh(vg, std({ map: vt, roughness: 0.95 }), g, 0, 0, -0.012); }
  const items: [string, number, number, number, number][] = [["tire", -0.13, 0.025, -0.08, 0.085], ["tire2", -0.05, -0.018, 0.06, 0.085], ["tire3", 0.025, 0.03, -0.05, 0.085], ["sketch", 0.1, -0.01, 0.07, 0.085], ["ron", 0.155, 0.032, -0.12, 0.08]];
  const ph: Record<string, THREE.Mesh> = {};
  items.forEach(([k, x, y, rz, w], i) => { const h = k === "sketch" ? w * 560 / 440 : w * 530 / 440;
    const geo = new THREE.PlaneGeometry(w, h, 6, 6); const p = geo.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, 0.0012 * Math.sin(p.getX(j) * 60 + i) * Math.sin(p.getY(j) * 50));
    geo.computeVertexNormals(); const m = mesh(geo, std({ map: photoTex(k as "tire"), roughness: k === "sketch" ? 0.95 : 0.4, envMapIntensity: 0.8 }), g, x, y, 0.0015 + i * 0.0006, true); m.rotation.z = rz; ph[k] = m; });
  // elastic straps over the photos
  const strapT = ctx2("wfx_strap", 64, 256, (c, W, H) => { c.fillStyle = "#1d1d1f"; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 4) { c.fillStyle = "rgba(255,255,255,0.08)"; c.fillRect(0, y, W, 1); } });
  for (const x of [-0.085, 0.06]) mesh(new THREE.BoxGeometry(0.022, 0.172, 0.0016), std({ map: strapT, roughness: 0.9 }), g, x, 0, 0.0068);
  // pushpins + red string
  const pinHead = std({ color: "#c8141c", roughness: 0.35 }), steel = std({ color: "#c9cdd2", metalness: 1, roughness: 0.25 });
  const mkPin = () => { const p = new THREE.Group(); mesh(latheY([[0.0035, 0.0], [0.0035, 0.002], [0.0018, 0.003], [0.002, 0.008], [0.0042, 0.0095], [0.0042, 0.012], [0, 0.0125]], 20), pinHead, p); const n = mesh(new THREE.CylinderGeometry(0.0004, 0.0001, 0.009, 6), steel, p, 0, -0.0045, 0); void n; p.rotation.x = Math.PI / 2; return p; };
  const pins: THREE.Vector3[] = [[-0.13, 0.055], [-0.05, 0.012], [0.025, 0.06], [0.1, 0.03]].map(([x, y]) => new THREE.Vector3(x, y, 0.004));
  pins.forEach((p) => { const m = mkPin(); m.position.copy(p); g.add(m); });
  const ronPin = new THREE.Vector3(0.155, 0.06, 0.004), stab = mkPin(); g.add(stab);
  const strM = std({ color: "#b3121a", roughness: 0.8 });
  const str = (a: THREE.Vector3, b: THREE.Vector3) => { const mid = a.clone().lerp(b, 0.5); mid.z += 0.003; mid.y -= 0.006; const c = new THREE.QuadraticBezierCurve3(a.clone().setZ(0.009), mid, b.clone().setZ(0.009)); return mesh(new THREE.TubeGeometry(c, 16, 0.0007, 5), strM, g, 0, 0, 0, false); };
  str(pins[0], pins[3]); str(pins[1], pins[3]); str(pins[2], pins[3]); str(pins[0], pins[1]);
  const lastStr = str(pins[3], ronPin);
  g.update = (t: number) => { const a = t - pinAt;
    // the pin flies in along +z, stabs, the photo dents and wobbles
    const z = a < -0.12 ? 0.08 : a < 0 ? 0.004 + 0.076 * (-a / 0.12) : 0.004; stab.position.set(ronPin.x, ronPin.y, z); stab.visible = a > -0.4;
    lastStr.visible = a >= 0; const w = a >= 0 && a < 0.5 ? Math.sin(a * 40) * Math.exp(-a * 8) : 0; ph.ron.rotation.z = -0.12 + w * 0.06; ph.ron.position.z = 0.0039 - (a >= 0 && a < 0.06 ? 0.0012 : 0); };
  g.update(-9); g.userData.noInk = true; return g;
}

// ---------------------------------------------------------------- cartoon thought bubble with a pancake-flat tire
function flatTireTex() {
  return ctx2("wfx_flattire", 512, 384, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.lineJoin = "round"; g.lineCap = "round";
    const cx = W / 2, by = H * 0.74;
    // puddle-flat tire: a wide squashed blob, rim nearly on the ground
    g.fillStyle = "#3b3d42"; g.strokeStyle = "#111"; g.lineWidth = 12;
    g.beginPath(); g.moveTo(cx - 200, by); g.bezierCurveTo(cx - 230, by - 30, cx - 170, by - 100, cx - 60, by - 112); g.lineTo(cx + 60, by - 112); g.bezierCurveTo(cx + 170, by - 100, cx + 230, by - 30, cx + 200, by); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = "#5a5d63"; g.lineWidth = 7; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(cx + i * 40, by - 8); g.lineTo(cx + i * 44, by - 28); g.stroke(); }
    g.fillStyle = "#c9ced6"; g.strokeStyle = "#111"; g.lineWidth = 10; g.beginPath(); g.ellipse(cx, by - 100, 82, 46, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#8d939c"; g.beginPath(); g.ellipse(cx, by - 100, 30, 17, 0, 0, 7); g.fill(); g.stroke();
    // squish lines + a droopy little face
    g.strokeStyle = "#111"; g.lineWidth = 8; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 230, by - 70); g.lineTo(cx + s * 265, by - 82); g.moveTo(cx + s * 232, by - 40); g.lineTo(cx + s * 272, by - 40); g.stroke(); }
    g.fillStyle = "#111"; g.beginPath(); g.arc(cx - 100, by - 52, 9, 0, 7); g.arc(cx + 100, by - 52, 9, 0, 7); g.fill();
    g.lineWidth = 6; g.beginPath(); g.arc(cx, by - 18, 26, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke();
    g.fillStyle = "rgba(80,140,220,0.8)"; g.beginPath(); g.ellipse(cx, by + 20, 230, 18, 0, 0, 7); g.fill();
  });
}
export type Bubble = THREE.Group & { set(rise: number, pop?: number): void; update(t: number, cam?: THREE.Camera): void };
/** Cartoon thought bubble (about 0.5 m wide) with three trailing bubbles from the origin (the dash) up to the cloud,
 *  and the pancake-flat cartoon tire inside. set(rise 0..1, pop 0..1): rise grows it up from the source, pop bursts it
 *  into flying fragments. update(t, cam) turns it to face the camera. */
export function thoughtBubble(o: { width?: number } = {}): Bubble {
  const Wd = o.width ?? 0.5, g = new THREE.Group() as Bubble, cloud = new THREE.Group(); g.add(cloud);
  const sh = new THREE.Shape(), lobes = 11, a0 = 0;
  for (let i = 0; i < lobes; i++) { const a = a0 + (i / lobes) * Math.PI * 2, a1 = a0 + ((i + 1) / lobes) * Math.PI * 2, rx = 0.5, ry = 0.34;
    const p0 = new THREE.Vector2(Math.cos(a) * rx, Math.sin(a) * ry), p1 = new THREE.Vector2(Math.cos(a1) * rx, Math.sin(a1) * ry), mid = p0.clone().add(p1).multiplyScalar(0.5), out = mid.clone().normalize().multiplyScalar(0.12 + 0.03 * Math.sin(i * 2.3));
    if (i === 0) sh.moveTo(p0.x, p0.y); sh.quadraticCurveTo(mid.x + out.x * 1.6, mid.y + out.y * 1.6, p1.x, p1.y); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.022, bevelSegments: 5, curveSegments: 10 }); geo.translate(0, 0, -0.02); geo.scale(Wd, Wd, Wd);
  const white = std({ color: "#ffffff", roughness: 0.55, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.18 }), ink = new THREE.MeshBasicMaterial({ color: "#111111", side: THREE.BackSide }); ink.userData.noInk = true;
  const body = mesh(geo, white, cloud, 0, 0, 0, false); const outl = mesh(geo, ink, cloud, 0, 0, -0.002, false); outl.scale.set(1.035, 1.05, 1.2);
  const pic = mesh(new THREE.PlaneGeometry(Wd * 0.78, Wd * 0.78 * 0.75), new THREE.MeshBasicMaterial({ map: flatTireTex(), transparent: true }), cloud, 0, -0.01 * Wd, 0.06 * Wd, false); (pic.material as THREE.Material).userData.noInk = true;
  const small: THREE.Mesh[] = []; for (let i = 0; i < 3; i++) { const r = Wd * (0.03 + i * 0.022); const s = new THREE.Group(); const b = mesh(new THREE.SphereGeometry(r, 18, 12), white, s, 0, 0, 0, false); b.scale.z = 0.5;
    const ol = mesh(new THREE.SphereGeometry(r * 1.12, 18, 12), ink, s, 0, 0, 0, false); ol.scale.z = 0.5; g.add(s); small.push(s as unknown as THREE.Mesh); }
  const frags: THREE.Mesh[] = []; for (let i = 0; i < 12; i++) { const f = mesh(new THREE.SphereGeometry(Wd * 0.045, 10, 8), white, g, 0, 0, 0, false); f.scale.z = 0.5; f.visible = false; frags.push(f); }
  const ring = mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: "#111", transparent: true, side: THREE.DoubleSide }), g, 0, 0, 0, false); ring.visible = false;
  const top = new THREE.Vector3(0, Wd * 1.05, 0);
  g.set = (rise: number, pop = 0) => {
    const k = cl(rise), over = k < 1 ? k + 0.12 * Math.sin(k * Math.PI) : 1;   // overshoot pop-in
    small.forEach((s, i) => { const t = sst(i * 0.18, i * 0.18 + 0.25, k); s.position.set(Wd * (0.06 - i * 0.02), top.y * (0.18 + i * 0.22), 0); s.scale.setScalar(Math.max(0.001, t * (1 - sst(0, 0.2, pop)))); });
    const ck = sst(0.45, 1, over); cloud.position.copy(top).add(new THREE.Vector3(0, Wd * 0.25 * ck, 0)); cloud.scale.setScalar(Math.max(0.001, ck * (1 + 0.15 * sst(0, 0.15, pop)) * (pop > 0.15 ? 0 : 1)));
    void body; const pf = pop > 0.15; frags.forEach((f, i) => { f.visible = pf && pop < 1; if (!f.visible) return; const a = (i / frags.length) * Math.PI * 2, d = Wd * (0.35 + 0.6 * (pop - 0.15)); f.position.set(cloud.position.x + Math.cos(a) * d, cloud.position.y + Math.sin(a) * d * 0.7, 0); f.scale.setScalar(Math.max(0.001, 1 - pop)); });
    ring.visible = pf && pop < 0.7; ring.position.copy(cloud.position); ring.position.z = 0.01; ring.scale.setScalar(Wd * (0.3 + pop)); (ring.material as THREE.MeshBasicMaterial).opacity = 1 - pop / 0.7;
  };
  g.update = (_t: number, cam?: THREE.Camera) => { if (!cam || !g.parent) return; const cp = cam.getWorldPosition(new THREE.Vector3()); g.parent.worldToLocal(cp); g.rotation.y = Math.atan2(cp.x - g.position.x, cp.z - g.position.z); };
  g.set(1, 0); g.userData.noInk = true; return g;
}

// ---------------------------------------------------------------- snow piling on a hat -> snowman (shot 14/15)
export type SnowPile = THREE.Group & { set(k: number): void; burst(u: number): void };
/** Snow building up on a crouched character's hat (the group origin = the ground under him). headY = height of the hat's
 *  top, hatR = its radius. set(k): 0..0.35 a growing cap on the hat, 0.35..1 snow rises from the ground into a full
 *  snowman around him (two lumpy body balls + the snow-capped head). burst(u 0..1): it explodes into chunks + powder. */
export function snowHatPile(o: { headY?: number; hatR?: number; seed?: number } = {}): SnowPile {
  const g = new THREE.Group() as SnowPile, hy = o.headY ?? 1.05, hr = o.hatR ?? 0.16, S = snowMat(), seed = o.seed ?? 2;
  const capG = snowLump(1, seed, 4, 0.7, 0.12); const cap = mesh(capG, S, g, 0, hy, 0);
  const clipM = S.clone(); const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0); clipM.clippingPlanes = [plane]; clipM.userData.noInk = true;
  const lower = mesh(snowLump(0.46, seed + 1, 4, 0.35, 0.1), clipM, g, 0, 0.3, 0), mid = mesh(snowLump(0.34, seed + 2, 4, 0, 0.1), clipM, g, 0, 0.78, 0.0);
  // fresh snow surface on top of the rising fill
  const fill = mesh(new THREE.CircleGeometry(1, 40), S, g, 0, 0, 0, false); fill.rotation.x = -Math.PI / 2;
  const chunks: THREE.Mesh[] = []; const r = rng(seed); for (let i = 0; i < 22; i++) { const c = mesh(snowLump(0.06 + r() * 0.12, i + seed * 3, 2, 0.2, 0.3), S, g); c.visible = false; c.userData.r = [r(), r(), r(), r()]; chunks.push(c); }
  const pw = powder([0, 0.7, 0], [0], { count: 70, size: [0.15, 1.3], speed: 3, spread: 1.6 }); g.add(pw.obj);
  let bu = -1;
  g.set = (k: number) => { bu = -1; const c1 = sst(0, 0.35, k), c2 = sst(0.35, 1, k);
    cap.visible = true; cap.scale.set(hr * (1.05 + 0.5 * c2) * Math.max(0.05, c1), Math.max(0.01, 0.17 * c1 + 0.12 * c2), hr * (1.05 + 0.5 * c2) * Math.max(0.05, c1)); cap.position.y = hy - 0.005;
    const level = c2 * 1.12; g.updateMatrixWorld(true); const wy = new THREE.Vector3(0, level, 0).applyMatrix4(g.matrixWorld).y; plane.constant = wy;
    lower.visible = mid.visible = c2 > 0.001; fill.visible = c2 > 0.001 && c2 < 0.999;
    const rr = level < 0.3 ? 0.42 : level < 0.62 ? Math.sqrt(Math.max(0, 0.46 * 0.46 - (level - 0.3) ** 2)) + 0.02 : Math.sqrt(Math.max(0.001, 0.34 * 0.34 - (level - 0.78) ** 2));
    fill.position.y = level; fill.scale.setScalar(Math.max(0.01, rr)); chunks.forEach((ch) => (ch.visible = false)); pw.update(-5); };
  g.burst = (u: number) => { bu = u; cap.visible = lower.visible = mid.visible = fill.visible = u <= 0; const T = u * 0.7;
    chunks.forEach((c, i) => { c.visible = u > 0 && u < 1; if (!c.visible) return; const rr = c.userData.r as number[], a = rr[0] * 6.28, sp = 1.5 + rr[1] * 2.5, h0 = 0.2 + rr[2] * 1.0;
      c.position.set(Math.cos(a) * sp * T, Math.max(0.05, h0 + (1.5 + rr[3] * 2) * T - 4.9 * T * T), Math.sin(a) * sp * T); c.rotation.set(T * 6 * rr[1], T * 5, T * 4 * rr[2]); void i; });
    pw.update(u * 1.2); };
  g.set(0); void bu; g.userData.noInk = true; return g;
}
// ---------------------------------------------------------------- air chuck on a hose
export type AirChuck = THREE.Group & { setHose(endWorld: THREE.Vector3): void; setFlow(k: number): void; tip: THREE.Object3D };
/** A small shop air chuck (inflator): rubber grip sleeve, brass body with a red lever, inline pressure dial, chrome ball-chuck head
 *  with a dark seal, brass swivel and a black braided hose. Origin = the grip; the mouth points +z (to the valve); the hose leaves the
 *  back (-z). userData.holdA = the Object3D a hand snaps to (x axis = the grip axis). setHose(world point) re-routes the hose to a
 *  point (it sags to the floor on the way); setFlow(k) squeezes the lever. */
export function airChuck(): AirChuck {
  const g = new THREE.Group() as AirChuck, brassM = std({ color: "#c79a3c", metalness: 1, roughness: 0.28, envMapIntensity: 1.3 }), chromeM = std({ color: "#dfe5ec", metalness: 1, roughness: 0.2, envMapIntensity: 1.4 });
  const rub = std({ color: "#1b1c1f", roughness: 0.8 }), red = std({ color: "#d3262a", roughness: 0.4 });
  // rubber grip sleeve (with finger ribs) and the brass body inside it
  const sleeve = latheY([[0.0150, -0.055], [0.0172, -0.052], [0.0172, 0.02], [0.0150, 0.024]], 28); sleeve.rotateX(Math.PI / 2);
  mesh(sleeve, rub, g);
  for (let i = 0; i < 6; i++) { const r = mesh(new THREE.TorusGeometry(0.0173, 0.0013, 6, 28), std({ color: "#2c2d31", roughness: 0.7 }), g, 0, 0, -0.046 + i * 0.0105, false); void r; }
  mesh(latheZ([[0.0125, -0.07], [0.0125, 0.045]], 20), brassM, g);
  // head: brass collar, chrome ball-chuck, dark seal at the mouth
  mesh(latheZ([[0.0155, 0.022], [0.0155, 0.036], [0.0125, 0.038], [0.0125, 0.05]], 28), brassM, g);
  mesh(latheZ([[0.0112, 0.05], [0.0165, 0.056], [0.0185, 0.07], [0.0165, 0.086], [0.0105, 0.094], [0.0072, 0.0945]], 32), chromeM, g);
  const seal = mesh(new THREE.TorusGeometry(0.0083, 0.0021, 10, 24), rub, g, 0, 0, 0.0955, false);
  const hexN = mesh(new THREE.CylinderGeometry(0.0158, 0.0158, 0.008, 6).rotateX(Math.PI / 2), brassM, g, 0, 0, 0.046); void hexN; void seal;
  // red lever on a pivot, fingers squeeze it toward the grip
  const lever = new THREE.Group(); lever.position.set(0, 0.0185, 0.034); g.add(lever);
  const ls = new THREE.Shape(); ls.moveTo(0, 0); ls.lineTo(-0.075, 0.0); ls.quadraticCurveTo(-0.082, 0.001, -0.078, 0.007); ls.lineTo(-0.003, 0.012); ls.lineTo(0, 0);
  const lg = new THREE.ExtrudeGeometry(ls, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 2 }); lg.translate(0, 0, -0.006); lg.rotateY(-Math.PI / 2);
  mesh(lg, red, lever); mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.016, 10).rotateZ(Math.PI / 2), chromeM, lever, 0, 0.001, 0, false);
  // inline pressure dial on top of the body
  const dial = new THREE.Group(); dial.position.set(0, 0.0185, -0.03); g.add(dial);
  mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.02, 14), chromeM, dial, 0, 0.007, 0, false);
  const DY = 0.03;
  mesh(new THREE.TorusGeometry(0.0235, 0.0034, 12, 36).rotateY(Math.PI / 2), chromeM, dial, 0, DY, 0);
  mesh(new THREE.CylinderGeometry(0.0235, 0.0235, 0.007, 36).rotateZ(Math.PI / 2), std({ color: "#1c1d20", roughness: 0.5 }), dial, 0, DY, 0, false);
  const face = ctx2("wfx_chuckdial", 256, 256, (c, W, H) => { c.fillStyle = "#f4f4ee"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 2, 0, 7); c.fill(); c.strokeStyle = "#111"; c.fillStyle = "#111"; c.lineWidth = 4; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 26px ${FONT}`;
    for (let i = 0; i <= 12; i++) { const a = Math.PI * 0.75 + (i / 12) * Math.PI * 1.5, r0 = i % 2 ? 100 : 90; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); c.lineTo(W / 2 + Math.cos(a) * 112, H / 2 + Math.sin(a) * 112); c.stroke(); if (i % 2 === 0) c.fillText(String(i * 10), W / 2 + Math.cos(a) * 72, H / 2 + Math.sin(a) * 72); }
    c.fillStyle = "#d3262a"; c.font = `800 22px ${FONT}`; c.fillText("PSI", W / 2, H / 2 + 38); c.fillStyle = "#111"; c.beginPath(); c.arc(W / 2, H / 2, 8, 0, 7); c.fill();
    c.strokeStyle = "#d3262a"; c.lineWidth = 7; c.beginPath(); c.moveTo(W / 2, H / 2); const a = Math.PI * 0.75 + 0.22 * Math.PI * 1.5; c.lineTo(W / 2 + Math.cos(a) * 88, H / 2 + Math.sin(a) * 88); c.stroke(); });
  const fmat = std({ map: face, roughness: 0.5 });
  for (const sd of [1, -1]) { const f = mesh(new THREE.CircleGeometry(0.0225, 36), fmat, dial, sd * 0.0037, DY, 0, false); f.rotation.y = sd * Math.PI / 2; }
  // swivel + hose clamp at the back
  mesh(latheZ([[0.0105, -0.07], [0.0105, -0.082], [0.0085, -0.084], [0.0085, -0.095]], 22), brassM, g);
  for (const z of [-0.088, -0.094]) mesh(new THREE.TorusGeometry(0.0093, 0.0016, 8, 20), chromeM, g, 0, 0, z, false);
  // the hose (rebuilt in setHose)
  const hoseM = std({ color: "#17181b", roughness: 0.7 }), hose = new THREE.Mesh(new THREE.BufferGeometry(), hoseM); hose.castShadow = true; hose.userData.noInk = true; hose.frustumCulled = false; g.add(hose);
  g.setHose = (endW: THREE.Vector3) => { g.updateWorldMatrix(true, false); const a = new THREE.Vector3(0, 0, -0.095), a2 = a.clone().add(new THREE.Vector3(0, -0.02, -0.12));
    const e = g.worldToLocal(endW.clone()), wA = g.localToWorld(a2.clone()), pts: THREE.Vector3[] = [a, a2];
    for (let i = 1; i <= 5; i++) { const k = i / 5, w = wA.clone().lerp(endW, k); w.y = Math.max(0.025, lerp(wA.y, endW.y, k) - 0.35 * Math.sin(Math.PI * k) * Math.min(1, wA.distanceTo(endW) / 1.2) - 0.12 * Math.sin(Math.PI * k)); w.x += 0.12 * Math.sin(k * 7); pts.push(g.worldToLocal(w)); }
    pts.push(e); const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5); hose.geometry.dispose(); hose.geometry = new THREE.TubeGeometry(curve, 64, 0.0085, 10, false); };
  g.setFlow = (k: number) => { lever.rotation.x = 0.0 + 0.0; lever.rotation.z = 0; lever.rotation.x = -0.22 * k; };
  const tip = new THREE.Object3D(); tip.position.set(0, 0, 0.0955); g.add(tip); g.tip = tip;
  const ha = new THREE.Object3D(); ha.rotation.set(0, -Math.PI / 2, 0); g.add(ha); g.userData.holdA = ha;
  g.setHose(new THREE.Vector3(-3, 0.5, 0)); g.userData.noInk = true; return g;
}
/** for harnesses / sets that want to attach the powder system of a pile to the camera sort */
export const wfxUtil = { hash, fbm, rng, sst };
