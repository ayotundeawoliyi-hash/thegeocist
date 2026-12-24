// THE DIPPER: the sets, in a bright toy-like 3D look (patchwork fields of green and gold, round trees, puffy clouds,
// a painted asphalt runway, warm hill towns far off), with the steamboat kit's light and ink. World metres, y up.
//   world():    terrain (flat airfield round the origin, rolling patchwork hills outside), runway along x at z = 0,
//               apron z -20..-70, hangars, tower, radar tower at RADAR, the border fence at x = BORDER, clouds, city.
//   H(x, z):    terrain height.  COURSE_Z: the line the jets fly along (z = 900).
//   jet(kind):  a jet, nose to +x, 14 m long, origin at its middle (gold: name band on the nose, setPink(k)).
//   radarRoom(), warRoom(): interiors.  missile(), splash(): the paint missile and its pink splash.
import * as THREE from "three";
import { box, cyl, mesh, rng, canvasTex, pbr } from "../barings/real";
import { flatPaint } from "../steamboat/kit/painted_wood";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type V3 = [number, number, number];
export const COURSE_Z = 900, BORDER = 1250, HILL = 200;
export const RADAR: V3 = [90, 0, -62];
/** the enemy radar on a hilltop past the border, looking back down the course (-x) */
export const ENEMY: V3 = [1540, 0, COURSE_Z - 20];
/** the war-room model is centred on this world point; 1 m of table = 260 m of land */
export const MODEL_C = [890, COURSE_Z], TABLE_Y = 0.82;
export const modelPt = (x: number, y: number, z: number): V3 => [(x - MODEL_C[0]) / 260, TABLE_Y + 0.004 + y / 260, (z - MODEL_C[1]) / 260];
const memo = new Map<string, unknown>();
const once = <T>(k: string, f: () => T): T => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k) as T; };
const flat = (c: string, r = 0.75) => once("f" + c + r, () => flatPaint(c, r));
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ terrain
/** terrain height: flat airfield, then rolling hills; along the course z = COURSE_Z a row of round hills every 170 m */
export function H(x: number, z: number) {
  const r = Math.hypot(x * 0.75, z * 1.0);
  const out = sm(230, 420, r);
  const roll = 16 + 12 * Math.sin(x * 0.011 + 1.0) * Math.sin(z * 0.013 + 0.4) + 8 * Math.sin(x * 0.027 - z * 0.019);
  const dz = z - COURSE_Z;
  const row = 42 * Math.pow(0.5 - 0.5 * Math.cos((2 * Math.PI * (x - 40)) / HILL), 1.3) * (0.78 + 0.22 * Math.sin(x * 0.0041 + 0.7)) * (0.8 + 0.2 * Math.cos((2 * Math.PI * dz) / 300));
  const nearCourse = sm(420, 140, Math.abs(dz));
  return out * (roll * (1 - 0.7 * nearCourse) + row * nearCourse + 4);
}
// the patchwork: one big painted texture over the whole land (1 px ~ 1 m): wavy fields of greens and golds with
// furrow rows, darker hedge lines between fields, and short mown grass round the airfield
export const LAND = { x0: -1700, z0: -1900, size: 4400, n: 4096 };
const FIELD = ["#f4c92c", "#f0b820", "#f7d75a", "#e9c23a", "#d8b434", "#f2c040", "#ebb92e", "#5aa634", "#4c9a2e", "#6fb63c"].map((c) => new THREE.Color(c));
const fid = (x: number, z: number) => { const fx = Math.floor((x + 22 * Math.sin(z / 55)) / 64), fz = Math.floor((z + 20 * Math.sin(x / 70)) / 52); return [fx, fz, Math.abs(Math.sin(fx * 127.1 + fz * 311.7) * 43758.5) % 1]; };
export const landTex = () => once("land", () => {
  const { x0, z0, size, n } = LAND, c = document.createElement("canvas"); c.width = c.height = n;
  const g = c.getContext("2d")!, img = g.createImageData(n, n), D = img.data, k = size / n;
  const grass = new THREE.Color("#72c043"), grass2 = new THREE.Color("#63b23a");
  let prevRow = new Int32Array(n);
  for (let j = 0; j < n; j++) { const z = z0 + j * k; let prevId = -1; const row = new Int32Array(n);
    for (let i = 0; i < n; i++) { const x = x0 + i * k; const [fx, fz, h] = fid(x, z); const id = (fx * 7919 + fz * 104729) | 0; row[i] = id;
      const near = sm(300, 210, Math.hypot(x * 0.75, z));
      const col = FIELD[Math.floor(h * FIELD.length)]; let r = col.r, gg = col.g, b = col.b;
      // furrows: stripes across the field in its own direction
      const ang = h * 6.28, s = Math.sin((x * Math.cos(ang) + z * Math.sin(ang)) * 1.4); const f = 1 + 0.07 * s;
      r *= f; gg *= f; b *= f;
      if (near > 0) { const gm = (Math.floor(x / 9) + Math.floor(z / 9)) % 2 ? grass : grass2; r += (gm.r - r) * near; gg += (gm.g - gg) * near; b += (gm.b - b) * near; }
      const edge = (id !== prevId && i > 0) || (j > 0 && prevRow[i] !== id);
      if (edge && near < 0.5) { r = 0.22; gg = 0.42; b = 0.14; }
      prevId = id; const o = (j * n + i) * 4;
      D[o] = Math.min(255, Math.pow(r, 1 / 2.2) * 255); D[o + 1] = Math.min(255, Math.pow(gg, 1 / 2.2) * 255); D[o + 2] = Math.min(255, Math.pow(b, 1 / 2.2) * 255); D[o + 3] = 255; }
    prevRow = row; }
  g.putImageData(img, 0, 0);
  // thicken the hedge lines a touch
  g.globalCompositeOperation = "source-over";
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t; });

const detailTex = () => once("det", () => { const t = canvasTex(256, 256, (g) => {
  g.fillStyle = "#cccccc"; g.fillRect(0, 0, 256, 256); const r = rng(21);
  for (let i = 0; i < 2600; i++) { const x = r() * 256, y = r() * 256, l = 4 + r() * 10, v = 150 + r() * 105; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.5 + r() * 2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 4, y - l * 0.6, x + (r() - 0.5) * 6, y - l); g.stroke(); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t; });
/** soft cloud shadows drifting over the land with the clouds (they move +x at 9 m/s): a tiling blob texture, 900 m a tile */
const cloudShadowTex = () => once("cloudShTex", () => { const t = canvasTex(512, 512, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512); const r = rng(23);
    for (let i = 0; i < 22; i++) { const x = r() * 512, y = r() * 512, rr = 40 + r() * 60;
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { const gr = g.createRadialGradient(x + dx, y + dy, rr * 0.2, x + dx, y + dy, rr);
        gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.6, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y + dy, rr, 0, 7); g.fill(); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t; });
const CLOUD_FRAG = `{ float cs = texture2D(tCl, (vCw.xz - vec2(uWT * 9.0, 0.0)) / 900.0).r; cs = smoothstep(0.25, 0.75, cs);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.56, 0.62, 0.8), cs); }`;
const cloudy = (sh: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }) => { sh.uniforms.tCl = { value: cloudShadowTex() }; sh.uniforms.uWT = WIND;
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCw; uniform sampler2D tCl; uniform float uWT;").replace("#include <map_fragment>", "#include <map_fragment>\n" + CLOUD_FRAG); };
export function terrain(size = 4400, seg = 640, cx = 500, cz = 300) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z));
    uv.setXY(i, (x - LAND.x0) / LAND.size, 1 - (z - LAND.z0) / LAND.size);
  }
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: landTex(), roughness: 0.95 });
  // close up the 1 m texture is soft: multiply a tiled painted-grass detail (world-space, 3 m tiles) that fades with distance
  const det = detailTex();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tDet = { value: det };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; varying vec3 vCw;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vCw = vWp;");
    cloudy(sh);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; uniform sampler2D tDet;")
      .replace("#include <map_fragment>", "#include <map_fragment>\n{ float dd = length(vWp - cameraPosition); vec3 dt = texture2D(tDet, vWp.xz / 3.0).rgb; vec3 dt2 = texture2D(tDet, vWp.xz / 17.0).rgb; diffuseColor.rgb *= mix(dt * 1.25, vec3(1.0), smoothstep(40.0, 260.0, dd)) * mix(dt2 * 1.2, vec3(1.0), smoothstep(300.0, 1200.0, dd)); }");
  };
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = true; return o;
}

/** wind: one shared clock for everything that sways (world().wind(t) sets it each frame). The patch bends a plant in
 *  WORLD space after instancing, so a whole field leans the same way and gusts roll across it, like wind over wheat. */
export const WIND = { value: 0 };
export const windy = <M extends THREE.Material>(m: M, amp: number, freq: number, y0 = 0): M => {
  m.onBeforeCompile = (sh) => { sh.uniforms.uWT = WIND;
    cloudy(sh);
    sh.vertexShader = "uniform float uWT; varying vec3 vCw;\n" + sh.vertexShader.replace("#include <project_vertex>", `
      vec4 mvPosition = vec4(transformed, 1.0); float wsc = 1.0;
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition; wsc = length(instanceMatrix[1].xyz);
      #endif
      mvPosition = modelMatrix * mvPosition;
      { vec3 o = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      #ifdef USE_INSTANCING
        o = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      #endif
        float ph = uWT * ${freq.toFixed(3)} - o.x * 0.11 - o.z * 0.04;
        float gust = 0.55 + 0.45 * sin(uWT * 0.7 - o.x * 0.018 + o.z * 0.007);
        float k = ${amp.toFixed(4)} * gust * max(0.0, position.y - (${y0.toFixed(3)})) * wsc;
        mvPosition.x += k * (0.6 + sin(ph) + 0.3 * sin(ph * 2.7 + 1.3));
        mvPosition.z += k * 0.35 * cos(ph * 0.83 + 0.7); }
      vCw = mvPosition.xyz;
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`); };
  m.customProgramCacheKey = () => `wind${amp}_${freq}_${y0}`;
  return m; };
/** split points into ~400 m chunks so each instanced mesh is frustum-culled on its own */
const chunks = <T extends number[]>(pts: T[], size = 400) => { const m = new Map<string, T[]>(); for (const p of pts) { const k = Math.floor(p[0] / size) + "," + Math.floor(p[1] / size); if (!m.has(k)) m.set(k, []); m.get(k)!.push(p); } return [...m.values()]; };
/** toy trees (instanced): a short trunk under a crown of three soft lobes, each tree its own shade of green */
/** a clump of leaves: a sphere pushed in and out by a few overlapping bumps (smooth shaded), so a crown reads as foliage */
const leafClump = (seed: number, det = 3) => once("clump" + seed + det, () => {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, det); g.deleteAttribute("normal"); g = mergeVertices(g);
  const P = g.attributes.position as THREE.BufferAttribute, r = rng(seed), bumps = Array.from({ length: 9 }, () => [new THREE.Vector3(r() - 0.5, r() - 0.3, r() - 0.5).normalize(), 0.12 + r() * 0.16, 0.5 + r() * 0.4]);
  const v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); let k = 1 - 0.08;
    for (const [d, a, w] of bumps as [THREE.Vector3, number, number][]) { const c = v.dot(d); if (c > 1 - w) k += a * Math.pow((c - (1 - w)) / w, 2); }
    k += 0.035 * Math.sin(v.x * 11 + seed) * Math.sin(v.y * 9) * Math.sin(v.z * 10 - seed); if (v.y < -0.2) k *= 0.9 + 0.1 * (1 + v.y);
    P.setXYZ(i, v.x * k, v.y * k * 0.92, v.z * k); }
  g.computeVertexNormals(); return g; });
/** leaves: soft light and dark leaf shapes on white (the instance colour tints it), so crowns are never plain */
const leafTex = () => once("leafTex", () => { const t = canvasTex(256, 256, (g) => { g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, 256, 256); const r = rng(77);
  for (let i = 0; i < 900; i++) { const v = r() < 0.5 ? 150 + r() * 50 : 235 + r() * 20; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 3 + r() * 5, 1.6 + r() * 2.4, r() * 3, 0, 7); g.fill(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t; });
export function forest(p: THREE.Object3D, n: number, seed: number, area: (r: () => number) => [number, number] | null, scale = 1) {
  const r = rng(seed), all: number[][] = [];
  for (let i = 0; i < n * 3 && all.length < n; i++) { const a = area(r); if (a) all.push([a[0], a[1], (0.7 + r() * 0.6) * scale, r()]); }
  const lobe = leafClump(5), lobe2 = leafClump(9), lobe3 = leafClump(14), tg = once("trunkG", () => new THREE.CylinderGeometry(0.2, 0.34, 2, 8));
  const lm = once("lobeM", () => windy(new THREE.MeshStandardMaterial({ color: "#ffffff", map: leafTex(), roughness: 0.85 }), 0.07, 1.3, -1)), tm = once("trunkM", () => new THREE.MeshStandardMaterial({ color: "#7a4e2a", roughness: 0.9 }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  const greens = ["#2f8a2e", "#3a9a34", "#47a83a", "#2a7a30", "#55b040", "#23702c"];
  for (const pts of chunks(all)) {
    const c1 = new THREE.InstancedMesh(lobe, lm, pts.length), c2 = new THREE.InstancedMesh(lobe2, lm, pts.length), c3 = new THREE.InstancedMesh(lobe3, lm, pts.length), trunk = new THREE.InstancedMesh(tg, tm, pts.length);
    pts.forEach(([x, z, s, h], i) => {
      const y = H(x, z);
      trunk.setMatrixAt(i, M.compose(P.set(x, y + 1 * s, z), Q, S.set(s, s, s)));
      c1.setMatrixAt(i, M.compose(P.set(x, y + 3.1 * s, z), Q, S.set(2.0 * s, 2.0 * s, 2.0 * s)));
      c2.setMatrixAt(i, M.compose(P.set(x - 0.9 * s, y + 3.9 * s, z + 0.5 * s), Q, S.set(1.45 * s, 1.4 * s, 1.45 * s)));
      c3.setMatrixAt(i, M.compose(P.set(x + 0.8 * s, y + 4.3 * s, z - 0.3 * s), Q, S.set(1.2 * s, 1.15 * s, 1.2 * s)));
      C.set(greens[Math.floor(h * greens.length)]); c1.setColorAt(i, C); C.offsetHSL(0, 0, 0.05); c2.setColorAt(i, C); C.offsetHSL(0, 0, 0.04); c3.setColorAt(i, C);
    });
    for (const o of [c1, c2, c3, trunk]) { o.castShadow = true; o.receiveShadow = true; o.computeBoundingSphere(); p.add(o); }
  }
}
/** clustered woods: sample round cluster centres, then trees round each */
export const woods = (centres: number, spread: number, avoid: (x: number, z: number) => boolean, seed = 13) => { const r0 = rng(seed), C: [number, number, number][] = [];
  for (let i = 0; i < centres; i++) C.push([-1100 + r0() * 3400, -1300 + r0() * 2900, 15 + r0() * spread]);
  return (r: () => number): [number, number] | null => { const c = C[Math.floor(r() * C.length)], a = r() * 6.283, d = Math.sqrt(r()) * c[2]; const x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d; return avoid(x, z) ? null : [x, z]; }; };

/** hedgerows: little bushes along the field edges */
export function hedges(p: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, avoid: (x: number, z: number) => boolean, seed = 31) {
  const r = rng(seed), pts: number[][] = [], st = 6;
  for (let x = x0; x < x1; x += st) for (let z = z0; z < z1; z += st) {
    const a = fid(x, z), bx = fid(x + st, z), bz = fid(x, z + st);
    if ((a[0] !== bx[0] || a[1] !== bx[1] || a[0] !== bz[0] || a[1] !== bz[1]) && r() < 0.28 && !avoid(x, z)) pts.push([x + r() * 2, z + r() * 2, 1.7 + r() * 1.6]);
  }
  const g = leafClump(21), m = windy(new THREE.MeshStandardMaterial({ color: "#ffffff", map: leafTex(), roughness: 0.9 }), 0.06, 1.5, -1);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  for (const ch of chunks(pts)) { const im = new THREE.InstancedMesh(g, m, ch.length);
    ch.forEach(([x, z, s], i) => { im.setMatrixAt(i, M.compose(P.set(x, H(x, z) + s * 0.55, z), Q, S.set(s * 1.3, s, s * 1.3))); C.setHSL(0.28 + r() * 0.05, 0.5, 0.24 + r() * 0.07); im.setColorAt(i, C); });
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); p.add(im); }
}
/** round hay bales lying in the golden fields */
export function bales(p: THREE.Object3D, n: number, avoid: (x: number, z: number) => boolean, seed = 41) {
  const r = rng(seed), pts: number[][] = [];
  for (let i = 0; i < n * 6 && pts.length < n; i++) { const x = -1000 + r() * 3200, z = -1200 + r() * 2800; const h = fid(x, z)[2]; const ci = Math.floor(h * 10);
    if (ci < 7 && !avoid(x, z)) { const cx = x, cz = z, k = 2 + Math.floor(r() * 4); for (let j = 0; j < k; j++) pts.push([cx + j * 6 + r() * 2, cz + r() * 4, r() * 3]); } }
  const end = canvasTex(64, 64, (g) => { g.fillStyle = "#e9c04a"; g.fillRect(0, 0, 64, 64); g.strokeStyle = "#b8902a"; g.lineWidth = 2; g.beginPath(); for (let a = 0; a < 28; a += 0.2) g.lineTo(32 + Math.cos(a) * a * 1.1, 32 + Math.sin(a) * a * 1.1); g.stroke(); });
  const side = canvasTex(64, 64, (g) => { g.fillStyle = "#e3b844"; g.fillRect(0, 0, 64, 64); g.strokeStyle = "rgba(150,110,30,0.5)"; for (let y = 2; y < 64; y += 5) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 2); g.stroke(); } });
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.85, 0.85, 1.3, 18), [new THREE.MeshStandardMaterial({ map: side, roughness: 0.95 }), new THREE.MeshStandardMaterial({ map: end, roughness: 0.95 }), new THREE.MeshStandardMaterial({ map: end, roughness: 0.95 })], pts.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), E = new THREE.Euler();
  pts.forEach(([x, z, a], i) => { Q.setFromEuler(E.set(Math.PI / 2, a, 0, "YXZ")); im.setMatrixAt(i, M.compose(P.set(x, H(x, z) + 0.82, z), Q, S)); });
  im.castShadow = true; im.receiveShadow = true; p.add(im);
}
/** a farmstead: white house with a red roof, a red barn with white trim, a silo */
export function farm(p: THREE.Object3D, x: number, z: number, ry: number) {
  const G = new THREE.Group(); G.position.set(x, H(x, z) - 0.2, z); G.rotation.y = ry; p.add(G);
  const prism = (w: number, d: number, h: number, m: THREE.Material, y: number, px = 0) => { const sh = new THREE.Shape(); sh.moveTo(-d / 2 - 0.4, 0); sh.lineTo(0, h); sh.lineTo(d / 2 + 0.4, 0); sh.lineTo(-d / 2 - 0.4, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: w + 0.8, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(px - w / 2 - 0.4, y, 0); G.add(mesh(g, m)); };
  const wtex = canvasTex(128, 64, (g) => { g.fillStyle = "#f6f2ea"; g.fillRect(0, 0, 128, 64); g.fillStyle = "#4a6a9a"; for (const x of [16, 52, 88]) { g.fillRect(x, 18, 18, 22); g.fillStyle = "#ffffff"; g.fillRect(x + 8, 18, 2, 22); g.fillStyle = "#4a6a9a"; } });
  box(G, 8, 5, 6, new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.8 }), 0, 0, 0); prism(8, 6, 3, flat("#c8432e", 0.6), 5);
  box(G, 0.8, 2, 0.8, flat("#b0b0b0", 0.6), 2.4, 6, -1);
  const btex = canvasTex(128, 128, (g) => { g.fillStyle = "#b8352a"; g.fillRect(0, 0, 128, 128); g.fillStyle = "rgba(0,0,0,0.12)"; for (let x = 0; x < 128; x += 8) g.fillRect(x, 0, 2, 128);
    g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.strokeRect(40, 56, 48, 72); g.beginPath(); g.moveTo(40, 56); g.lineTo(88, 128); g.moveTo(88, 56); g.lineTo(40, 128); g.stroke(); });
  box(G, 12, 7, 9, new THREE.MeshStandardMaterial({ map: btex, roughness: 0.8 }), 14, 0, 2); prism(12, 9, 4.5, flat("#5a5e66", 0.6), 7, 14);
  cyl(G, 2.2, 2.2, 13, flat("#d8dce2", 0.35), 22.5, 0, -2.5, 20); const dome = mesh(new THREE.SphereGeometry(2.2, 20, 10, 0, 6.3, 0, Math.PI / 2), flat("#c8432e", 0.5)); dome.position.set(22.5, 13, -2.5); G.add(dome);
  return G;
}
/** a white wind turbine; returns the rotor to spin */
export function turbine(p: THREE.Object3D, x: number, z: number, ry: number) {
  const y = H(x, z), w = flat("#f4f6f8", 0.35); cyl(p, 0.9, 1.5, 48, w, x, y - 1, z, 16);
  const hub = new THREE.Group(); hub.position.set(x, y + 48, z); hub.rotation.y = ry; p.add(hub); box(hub, 2, 2, 4.5, w, 0, -1, -1, 0.4);
  const rot = new THREE.Group(); rot.position.set(0, 0, 1.6); hub.add(rot); const nose = mesh(new THREE.SphereGeometry(1.1, 16, 10), w); rot.add(nose);
  for (let k = 0; k < 3; k++) { const b = box(rot, 1.4, 22, 0.3, w, 0, 0, 0, 0.12); b.geometry.translate(0, 0, 0); const arm = new THREE.Group(); arm.rotation.z = (k * 2 * Math.PI) / 3; rot.add(arm); arm.add(b); b.position.set(0, 11.5, 0); }
  return rot;
}

// ------------------------------------------------------------------ airfield
const asphalt = () => once("asph", () => { const t = canvasTex(512, 512, (g) => {
  g.fillStyle = "#5d6170"; g.fillRect(0, 0, 512, 512); const r = rng(9);
  for (let i = 0; i < 14000; i++) { const v = 70 + r() * 60; g.fillStyle = `rgba(${v},${v + 4},${v + 14},0.5)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
function runwayTex(len: number) { return canvasTex(2048, 128, (g) => {
  const a = asphalt().image as HTMLCanvasElement; for (let x = 0; x < 2048; x += 512) for (let y = 0; y < 128; y += 512) g.drawImage(a, x, y);
  g.fillStyle = "#f4f2ea"; g.fillRect(0, 6, 2048, 5); g.fillRect(0, 117, 2048, 5);
  for (let x = 20; x < 2048; x += 2048 / (len / 18)) g.fillRect(x, 60, 2048 / (len / 18) * 0.5, 7);
  for (let i = 0; i < 8; i++) { g.fillRect(30 + i * 10, 20, 6, 88); g.fillRect(2048 - 36 - i * 10, 20, 6, 88); }
  g.fillStyle = "#f4f2ea"; g.fillRect(24, 14, 3, 100); g.fillRect(2048 - 27, 14, 3, 100);
  // runway numbers, read by a plane coming in from each end
  g.font = "bold 46px DejaVu Sans, Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  for (const [x, rot, txt] of [[150, Math.PI / 2, "09"], [2048 - 150, -Math.PI / 2, "27"]] as [number, number, string][]) { g.save(); g.translate(x, 64); g.rotate(rot); g.fillText(txt, 0, 0); g.restore(); }
  // touchdown zone bars (three, two, one pairs) and the big aiming-point blocks
  const px = 2048 / len;
  for (const end of [1, -1]) { const at = (d: number, w: number) => (end > 0 ? d * px : 2048 - d * px - w);
    g.fillRect(at(50, 48), 26, 48, 14); g.fillRect(at(50, 48), 88, 48, 14);
    ([[75, 3], [95, 2], [115, 1]] as number[][]).forEach(([d, n]) => { for (let k = 0; k < n; k++) { g.fillRect(at(d, 22), 22 + k * 7, 22, 4); g.fillRect(at(d, 22), 102 - k * 7, 22, 4); } }); }
  // rubber skid marks where the wheels touch down
  const r = rng(13); for (const xc of [330, 2048 - 330]) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(20,18,16,${0.05 + r() * 0.1})`; g.fillRect(xc + (r() - 0.5) * 260, 64 + (r() < 0.5 ? -1 : 1) * (6 + r() * 10), 30 + r() * 70, 2 + r() * 2); }
}); }
const concrete = () => once("conc", () => { const t = canvasTex(512, 512, (g) => {
  g.fillStyle = "#a59e93"; g.fillRect(0, 0, 512, 512); const r = rng(3);
  for (let i = 0; i < 9000; i++) { const v = 130 + r() * 55; g.fillStyle = `rgba(${v + 6},${v},${v - 10},0.45)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(60,52,44,${0.04 + r() * 0.06})`; g.lineWidth = 1 + r() * 2; const x = r() * 512, y = r() * 512, a = r() * 0.3 - 0.15;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y + 40 * a, x + 70 + r() * 60, y + 80 * a); g.stroke(); }
  g.strokeStyle = "rgba(78,70,62,0.55)"; g.lineWidth = 3; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 6); return t; });

/** vehicles: rounded bodies, glass with a highlight, wheels with hubcaps, arches, lights and bumpers */
const glassM = () => once("glassM", () => new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#d8f0ff"); gr.addColorStop(0.5, "#6a9cc8"); gr.addColorStop(1, "#2e4e78"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.moveTo(14, 0); g.lineTo(26, 0); g.lineTo(6, 64); g.lineTo(-6, 64); g.fill(); g.fillStyle = "rgba(255,255,255,0.3)"; g.beginPath(); g.moveTo(34, 0); g.lineTo(40, 0); g.lineTo(20, 64); g.lineTo(14, 64); g.fill(); }), roughness: 0.1, metalness: 0.3 }));
function wheels(p: THREE.Object3D, pts: number[][], r: number, w: number) {
  const tyre = flat("#24242a", 0.8), hub = flat("#e8eaee", 0.3), nut = flat("#8a9098", 0.4), arch = flat("#1c1c22", 0.6);
  for (const [x, z] of pts) { const sg = Math.sign(z) || 1;
    const t = mesh(new THREE.CylinderGeometry(r, r, w, 22), tyre); t.rotation.x = Math.PI / 2; t.position.set(x, r, z); p.add(t);
    const h = mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.62, 0.05, 18), hub); h.rotation.x = Math.PI / 2; h.position.set(x, r, z + sg * (w / 2 + 0.015)); p.add(h);
    const c = mesh(new THREE.CylinderGeometry(r * 0.17, r * 0.17, 0.08, 8), nut); c.rotation.x = Math.PI / 2; c.position.set(x, r, z + sg * (w / 2 + 0.04)); p.add(c);
    const a = mesh(new THREE.TorusGeometry(r * 1.12, 0.08, 6, 18, Math.PI), arch); a.position.set(x, r, z - sg * 0.02 + sg * (w / 2)); p.add(a); }
}
function lamps(p: THREE.Object3D, x: number, y: number, zs: number[], c: string, r = 0.12, back = false) {
  for (const z of zs) { const l = new THREE.Mesh(new THREE.CircleGeometry(r, 16), new THREE.MeshBasicMaterial({ color: c })); l.rotation.y = back ? -Math.PI / 2 : Math.PI / 2; l.position.set(x, y, z); p.add(l);
    const rim = mesh(new THREE.TorusGeometry(r, 0.025, 6, 16), flat("#d8dce2", 0.3)); rim.rotation.y = Math.PI / 2; rim.position.set(x, y, z); p.add(rim); }
}
/** a cab: rounded body, side windows, a raked windscreen, grille, headlights, mirrors, bumper (front faces +x) */
function cab(p: THREE.Object3D, x: number, w: number, h: number, d: number, col: THREE.Material, y0 = 0.55) {
  box(p, w, h, d, col, x, y0, 0, 0.22);
  box(p, w * 0.62, h * 0.4, d + 0.04, glassM(), x - w * 0.08, y0 + h * 0.5, 0, 0.06);
  const ws = box(p, 0.06, h * 0.42, d * 0.84, glassM(), x + w / 2 + 0.01, y0 + h * 0.48, 0, 0.03); void ws;
  box(p, 0.06, h * 0.28, d * 0.6, flat("#b8bec8", 0.25), x + w / 2 + 0.02, y0 + 0.12, 0, 0.03);
  for (let k = 0; k < 4; k++) box(p, 0.08, 0.03, d * 0.56, flat("#3a3f48", 0.4), x + w / 2 + 0.03, y0 + 0.17 + k * 0.08, 0);
  lamps(p, x + w / 2 + 0.04, y0 + 0.26, [-d * 0.36, d * 0.36], "#fffbe8", 0.13);
  box(p, 0.22, 0.26, d + 0.08, flat("#3a3f48", 0.5), x + w / 2 + 0.06, y0 - 0.18, 0, 0.08);
  for (const sz of [-1, 1]) { const m2 = box(p, 0.1, 0.24, 0.06, flat("#2a2f3a", 0.5), x + w / 2 - 0.15, y0 + h * 0.62, sz * (d / 2 + 0.16), 0.02); void m2; }
}
function fuelTruck(p: THREE.Object3D, x: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const red = flat("#d23a2e", 0.35), white = flat("#f4f4f2", 0.3), dk = flat("#2a2f3a", 0.5);
  box(g, 7.6, 0.35, 1.9, dk, -0.4, 0.6, 0, 0.05);
  cab(g, 3.45, 2.0, 1.75, 2.3, red, 0.7);
  const tank = mesh(new THREE.CylinderGeometry(1.05, 1.05, 4.8, 28), white); tank.rotation.z = Math.PI / 2; tank.position.set(-1.0, 2.0, 0); g.add(tank);
  for (const ex of [-3.4, 1.4]) { const cap = mesh(new THREE.SphereGeometry(1.05, 20, 12), white); cap.scale.set(0.25, 1, 1); cap.position.set(ex, 2.0, 0); g.add(cap); }
  for (const bx of [-3.0, -1.0, 1.0]) { const band = mesh(new THREE.CylinderGeometry(1.07, 1.07, 0.18, 28), red); band.rotation.z = Math.PI / 2; band.position.set(bx, 2.0, 0); g.add(band); }
  const tt = canvasTex(256, 64, (c) => { c.fillStyle = "#f4f4f2"; c.fillRect(0, 0, 256, 64); c.fillStyle = "#d23a2e"; c.font = "bold 40px DejaVu Sans, Arial"; c.textAlign = "center"; c.fillText("AVGAS", 128, 46); });
  for (const sz of [-1, 1]) { const tl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), new THREE.MeshBasicMaterial({ map: tt })); tl.position.set(-2.0, 2.0, sz * 1.075); if (sz < 0) tl.rotation.y = Math.PI; g.add(tl); }
  box(g, 3.6, 0.06, 0.5, flat("#9aa0a8", 0.4), -1.0, 3.06, 0); for (let k = 0; k < 7; k++) cyl(g, 0.025, 0.025, 0.45, flat("#9aa0a8", 0.4), -2.8 + k * 0.6, 3.06, 0.24, 6);
  const reel = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 18), dk); reel.rotation.x = Math.PI / 2; reel.position.set(-4.0, 1.1, 0); g.add(reel);
  lamps(g, -4.25, 0.95, [-0.75, 0.75], "#ff3a2a", 0.1, true);
  wheels(g, [[3.3, 0.98], [3.3, -0.98], [-1.8, 0.98], [-1.8, -0.98], [-3.1, 0.98], [-3.1, -0.98]], 0.5, 0.36);
}
function fireTruck(p: THREE.Object3D, x: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const red = flat("#d6262a", 0.32), dk = flat("#2a2f3a", 0.5), chrome = flat("#d8dce2", 0.2);
  box(g, 8.4, 0.35, 2.1, dk, -0.6, 0.6, 0, 0.05);
  cab(g, 3.6, 2.0, 1.9, 2.5, red, 0.7);
  const shutter = canvasTex(128, 128, (c) => { c.fillStyle = "#c8ccd2"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#9aa0a8"; for (let y = 0; y < 128; y += 8) c.fillRect(0, y, 128, 2); c.fillStyle = "#6a7078"; c.fillRect(56, 112, 16, 8); });
  const sh = new THREE.MeshStandardMaterial({ map: shutter, roughness: 0.4, metalness: 0.3 });
  box(g, 5.6, 2.0, 2.5, red, -0.9, 0.7, 0, 0.2);
  for (const sz of [-1, 1]) for (const bx of [-2.7, -0.9, 0.9]) box(g, 1.5, 1.4, 0.04, sh, bx, 0.95, sz * 1.27);
  box(g, 5.62, 0.16, 2.54, flat("#f4f4f2", 0.4), -0.9, 0.78, 0);
  for (const s2 of [-0.45, 0.45]) box(g, 6.0, 0.1, 0.1, chrome, -1.0, 2.85, s2); for (let k = 0; k < 13; k++) box(g, 0.08, 0.08, 0.9, chrome, -3.8 + k * 0.46, 2.85, 0);
  box(g, 0.5, 0.22, 2.0, dk, 3.6, 2.6, 0, 0.06); for (const lz of [-0.7, -0.25, 0.25, 0.7]) { const l = mesh(new THREE.BoxGeometry(0.34, 0.2, 0.34), new THREE.MeshBasicMaterial({ color: Math.abs(lz) > 0.5 ? "#ff3020" : "#3a7aff" })); l.position.set(3.6, 2.92, lz); g.add(l); }
  const nm = canvasTex(256, 64, (c) => { c.fillStyle = "#d6262a"; c.fillRect(0, 0, 256, 64); c.fillStyle = "#f2c230"; c.font = "bold 36px DejaVu Sans, Arial"; c.textAlign = "center"; c.fillText("FIRE  7", 128, 44); });
  for (const sz of [-1, 1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: nm })); t.position.set(3.5, 1.05, sz * 1.27); if (sz < 0) t.rotation.y = Math.PI; g.add(t); }
  lamps(g, -3.72, 0.95, [-0.85, 0.85], "#ff3a2a", 0.1, true);
  wheels(g, [[3.5, 1.08], [3.5, -1.08], [-2.4, 1.08], [-2.4, -1.08], [-3.6, 1.08], [-3.6, -1.08]], 0.55, 0.4);
}
function followMe(p: THREE.Object3D, x: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const yel = flat("#f2c230", 0.3), dk = flat("#2a2f3a", 0.5);
  const chk = canvasTex(256, 32, (c) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? "#151515" : "#f2c230"; c.fillRect(i * 8, j * 8, 8, 8); } });
  const cm = new THREE.MeshStandardMaterial({ map: chk, roughness: 0.4 });
  box(g, 4.0, 0.72, 1.8, yel, 0, 0.3, 0, 0.3);
  box(g, 3.7, 0.24, 1.84, [cm, cm, yel, yel, cm, cm], 0, 0.58, 0, 0.02);
  box(g, 2.3, 0.7, 1.6, yel, -0.3, 1.0, 0, 0.3);
  box(g, 1.9, 0.42, 1.64, glassM(), -0.3, 1.14, 0, 0.1);
  const ws = box(g, 0.06, 0.46, 1.36, glassM(), 0.86, 1.08, 0, 0.03); ws.rotation.z = 0.45;
  const rw = box(g, 0.06, 0.4, 1.36, glassM(), -1.46, 1.1, 0, 0.03); rw.rotation.z = -0.35;
  box(g, 0.2, 0.3, 1.84, dk, 2.02, 0.2, 0, 0.08); box(g, 0.2, 0.3, 1.84, dk, -2.02, 0.2, 0, 0.08);
  lamps(g, 2.03, 0.62, [-0.6, 0.6], "#fffbe8", 0.13); lamps(g, -2.03, 0.62, [-0.62, 0.62], "#ff3a2a", 0.1, true);
  box(g, 0.55, 0.16, 1.3, dk, -0.3, 1.72, 0, 0.04); for (const lz of [-0.5, 0.5]) { const l = mesh(new THREE.BoxGeometry(0.4, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: "#ffa020" })); l.position.set(-0.3, 1.9, lz); g.add(l); }
  const fs = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.34), new THREE.MeshBasicMaterial({ map: label("FOLLOW ME", 256, 64, "#151515", "#f2c230", 34), side: THREE.DoubleSide })); fs.position.set(-0.3, 2.15, 0); fs.rotation.y = Math.PI / 2; g.add(fs);
  cyl(g, 0.03, 0.03, 0.3, dk, -0.3, 1.88, 0, 6);
  wheels(g, [[1.3, 0.82], [1.3, -0.82], [-1.3, 0.82], [-1.3, -0.82]], 0.36, 0.26);
  return g;
}
function tug(p: THREE.Object3D, x: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const yel = flat("#f2c230", 0.35), dk = flat("#2a2f3a", 0.5);
  box(g, 3.2, 0.8, 1.9, yel, 0, 0.35, 0, 0.25); box(g, 0.3, 0.4, 2.0, dk, 1.65, 0.3, 0, 0.08); box(g, 0.3, 0.4, 2.0, dk, -1.65, 0.3, 0, 0.08);
  for (const [px, pz] of [[0.4, 0.85], [0.4, -0.85], [-1.2, 0.85], [-1.2, -0.85]]) cyl(g, 0.05, 0.05, 1.3, dk, px, 1.15, pz, 6);
  box(g, 1.8, 0.1, 1.9, yel, -0.4, 2.45, 0, 0.04); const ws = box(g, 0.04, 0.9, 1.6, glassM(), 0.42, 1.3, 0); void ws;
  box(g, 0.7, 0.5, 0.8, dk, -0.6, 1.15, 0, 0.1); const wh = mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 16), dk); wh.position.set(0.15, 1.6, 0); wh.rotation.y = Math.PI / 2; wh.rotation.x = 0.5; g.add(wh);
  lamps(g, 1.62, 0.75, [-0.6, 0.6], "#fffbe8", 0.1); const bc = mesh(new THREE.BoxGeometry(0.25, 0.14, 0.25), new THREE.MeshBasicMaterial({ color: "#ffa020" })); bc.position.set(-0.4, 2.57, 0); g.add(bc);
  wheels(g, [[1.0, 0.98], [1.0, -0.98], [-1.0, 0.98], [-1.0, -0.98]], 0.45, 0.34);
  return g;
}

/** a hangar like the storybook base: a red corrugated arch roof, a cream plaster front with a brick base, a window
 *  band and a painted sign over big sliding doors (olive, teal ...), lit inside, and a little office annex */
const facade = (w: number, h: number, num: string) => once("fac" + w + h + num, () => canvasTex(512, 256, (g) => {
  g.fillStyle = "#f3e6cc"; g.fillRect(0, 0, 512, 256); const r = rng(w);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${200 + r() * 40},${180 + r() * 40},${140 + r() * 40},0.25)`; g.fillRect(r() * 512, r() * 256, 2, 2); }
  const by = 256 - 256 * (1.3 / (h * 0.95)); g.fillStyle = "#b4573e"; g.fillRect(0, by, 512, 256 - by);
  g.strokeStyle = "rgba(255,220,190,0.45)"; g.lineWidth = 1.5; for (let y = by; y < 256; y += 5) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  const wy = 256 - 256 * (h * 0.8 / (h * 0.95)); g.fillStyle = "#e2d2b2"; g.fillRect(40, wy - 6, 432, 30);
  for (let x = 60; x < 460; x += 34) { g.fillStyle = "#5d8fbf"; g.fillRect(x, wy, 22, 18); g.fillStyle = "rgba(255,255,255,0.6)"; g.fillRect(x + 2, wy + 2, 6, 14); g.strokeStyle = "#ffffff"; g.lineWidth = 2; g.strokeRect(x, wy, 22, 18); }
  g.fillStyle = "#2f4a7a"; g.fillRect(186, wy - 44, 140, 34); g.strokeStyle = "#f2c230"; g.lineWidth = 3; g.strokeRect(188, wy - 42, 136, 30);
  g.fillStyle = "#ffffff"; g.font = "bold 22px DejaVu Sans, Arial"; g.textAlign = "center"; g.fillText("HANGAR " + num, 256, wy - 19);
}));
function hangar(p: THREE.Object3D, x: number, z: number, w = 44, d = 36, h = 12, roofC = "#c9503e", door = "#5f7f4a", num = "7") {
  const G = new THREE.Group(); G.position.set(x, 0, z); p.add(G);
  const shape = new THREE.Shape(); shape.moveTo(-w / 2, 0); shape.lineTo(-w / 2, h * 0.45); shape.quadraticCurveTo(0, h * 1.35, w / 2, h * 0.45); shape.lineTo(w / 2, 0); shape.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -d / 2);
  const ribs = once("ribs" + roofC, () => { const t = canvasTex(64, 512, (c) => { c.fillStyle = roofC; c.fillRect(0, 0, 64, 512);
    for (let y = 0; y < 512; y += 16) { c.fillStyle = "rgba(0,0,0,0.16)"; c.fillRect(0, y, 64, 5); c.fillStyle = "rgba(255,255,255,0.14)"; c.fillRect(0, y + 8, 64, 2); }
    c.fillStyle = "rgba(60,20,10,0.25)"; c.fillRect(0, 0, 3, 512); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.12, 0.08); return t; });
  const ft = facade(w, h, num).clone(); ft.repeat.set(1 / w, 1 / (h * 0.95)); ft.offset.set(0.5, 0); ft.needsUpdate = true;
  const shell = mesh(g, [new THREE.MeshStandardMaterial({ map: ft, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: "#ffffff", map: ribs, roughness: 0.55, metalness: 0.15 })]); G.add(shell);
  // the open bay: lit inside (warm ceiling lamps on a pale floor), doors slid half open
  box(G, w * 0.8, h * 0.7, 0.3, flat("#6a6f78", 0.9), 0, 0, d / 2 - 2.5);
  box(G, w * 0.8, 0.2, 3, flat("#c8c2b6", 0.9), 0, 0.01, d / 2 - 1.2);
  for (const lx of [-w * 0.25, 0, w * 0.25]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff2c8" })); l.position.set(lx, h * 0.62, d / 2 - 2.0); G.add(l); }
  const dtex = canvasTex(128, 128, (c) => { c.fillStyle = door; c.fillRect(0, 0, 128, 128); c.fillStyle = "rgba(0,0,0,0.2)"; for (let xx = 0; xx < 128; xx += 21) c.fillRect(xx, 0, 3, 128);
    c.fillStyle = "rgba(255,255,255,0.55)"; for (let xx = 6; xx < 128; xx += 21) c.fillRect(xx, 46, 10, 9); c.fillStyle = "#f2c230"; c.fillRect(0, 118, 128, 10); c.fillStyle = "#2a2a30"; for (let xx = 0; xx < 128; xx += 16) c.fillRect(xx, 118, 8, 10); });
  const dm = new THREE.MeshStandardMaterial({ map: dtex, roughness: 0.5, metalness: 0.2 });
  box(G, w * 0.3, h * 0.72, 0.5, dm, -w * 0.31, 0, d / 2 + 0.2, 0.1);
  box(G, w * 0.3, h * 0.72, 0.5, dm, w * 0.34, 0, d / 2 + 0.6, 0.1);
  // office annex with a red pitched roof, a door and a bench
  const ax = w / 2 + 4.5, wt = canvasTex(128, 64, (c) => { c.fillStyle = "#f3e6cc"; c.fillRect(0, 0, 128, 64); c.fillStyle = "#b4573e"; c.fillRect(0, 52, 128, 12);
    for (const xx of [14, 50, 92]) { c.fillStyle = "#5d8fbf"; c.fillRect(xx, 16, 20, 18); c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(xx, 16, 20, 18); } c.fillStyle = "#5f7f4a"; c.fillRect(70, 24, 14, 30); });
  box(G, 8, 4.2, 10, new THREE.MeshStandardMaterial({ map: wt, roughness: 0.8 }), ax, 0, d / 2 - 6);
  const sh = new THREE.Shape(); sh.moveTo(-4.6, 0); sh.lineTo(0, 2.4); sh.lineTo(4.6, 0); sh.lineTo(-4.6, 0);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: 10.8, bevelEnabled: false }); rg.translate(0, 0, -5.4); const rf = mesh(rg, flat(roofC, 0.6)); rf.position.set(ax, 4.2, d / 2 - 6); G.add(rf);
  return G;
}
function tower(p: THREE.Object3D, x: number, z: number) {
  const G = new THREE.Group(); G.position.set(x, 0, z); p.add(G);
  const cream = flat("#f3e6cc", 0.7), red = flat("#c9503e", 0.6);
  cyl(G, 2.4, 3.0, 15, cream, 0, 0, 0, 20);
  for (let k = 1; k < 4; k++) cyl(G, 3.05 - k * 0.15, 3.05 - k * 0.15, 0.25, flat("#b4573e", 0.6), 0, k * 3.8, 0, 20);
  cyl(G, 3.8, 3.4, 0.5, flat("#3f4652", 0.5), 0, 15, 0, 18);
  cyl(G, 4.4, 3.6, 3.4, new THREE.MeshStandardMaterial({ color: "#8fd0f0", roughness: 0.1, metalness: 0.35 }), 0, 15.5, 0, 16);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; const m = box(G, 0.14, 3.4, 0.14, flat("#3f4652", 0.5), Math.cos(a) * 4.05, 15.5, Math.sin(a) * 4.05); m.rotation.y = -a; }
  cyl(G, 5.0, 4.6, 0.7, red, 0, 18.9, 0, 18); cyl(G, 0.12, 0.12, 4, flat("#333", 0.5), 0, 19.6, 0, 6);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff4030" })); beacon.position.set(0, 23.7, 0); G.add(beacon);
  const wt = canvasTex(256, 128, (c) => { c.fillStyle = "#f3e6cc"; c.fillRect(0, 0, 256, 128); c.fillStyle = "#b4573e"; c.fillRect(0, 112, 256, 16);
    for (let row = 0; row < 2; row++) for (let xx = 12; xx < 250; xx += 30) { c.fillStyle = "#5d8fbf"; c.fillRect(xx, 18 + row * 48, 18, 26); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.strokeRect(xx, 18 + row * 48, 18, 26); } });
  box(G, 18, 7, 10, new THREE.MeshStandardMaterial({ map: wt, roughness: 0.8 }), -11, 0, 2);
  box(G, 18.6, 0.6, 10.6, red, -11, 7, 2);
  const sg = canvasTex(512, 96, (c) => { c.fillStyle = "#2f4a7a"; c.fillRect(0, 0, 512, 96); c.strokeStyle = "#f2c230"; c.lineWidth = 6; c.strokeRect(6, 6, 500, 84); c.fillStyle = "#fff"; c.font = "bold 50px DejaVu Sans, Arial"; c.textAlign = "center"; c.fillText("AIR BASE 7", 256, 66); });
  const sgn = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: sg })); sgn.position.set(-11, 8.6, 7.35); G.add(sgn);
  return G;
}
/** a radar station: a concrete pad, a square tower with a railed deck and a big curved rectangular antenna that turns
 *  (dish.rotation.y; the antenna faces +z in the dish group), an operations hut, sandbags, a fence and a flag.
 *  The antenna's centre sits 15.2 m above the station's origin. enemy: red-brown and charcoal, maroon flag. */
export function radarStation(p: THREE.Object3D, x: number, y: number, z: number, enemy = false) {
  const G = new THREE.Group(); G.position.set(x, y, z); p.add(G); const B = 0.6;
  const wallC = enemy ? "#9a5a48" : "#f3e6cc", trimC = enemy ? "#3a3236" : "#2f4a7a", flagC = enemy ? "#7a1e2e" : "#2f5aa8";
  const conc = flat("#b2aa9c", 0.85), steel = flat("#d2d6de", 0.45), darkS = flat(enemy ? "#3a3236" : "#4a5260", 0.5);
  box(G, 32, 5, 32, conc, 0, B - 5, 0, 0.3);
  const tt = canvasTex(128, 256, (c) => { c.fillStyle = wallC; c.fillRect(0, 0, 128, 256); const r = rng(enemy ? 5 : 6);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.06})`; c.fillRect(r() * 128, r() * 256, 3, 3); }
    c.fillStyle = trimC; c.fillRect(0, 0, 128, 14); c.fillRect(0, 120, 128, 6);
    for (const xx of [16, 52, 88]) { c.fillStyle = "#5d8fbf"; c.fillRect(xx, 30, 22, 30); c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(xx, 30, 22, 30); }
    c.fillStyle = trimC; c.fillRect(50, 196, 28, 60); });
  box(G, 6.5, 10.4, 6.5, new THREE.MeshStandardMaterial({ map: tt, roughness: 0.8 }), 0, B, 0, 0.15);
  const roofM = flat(enemy ? "#7a3a30" : "#c9503e", 0.65);
  box(G, 7.4, 0.35, 7.4, flat(trimC, 0.5), 0, B + 10.4, 0, 0.05);
  const hip = mesh(new THREE.CylinderGeometry(3.4, 5.6, 1.3, 4, 1), roofM); hip.rotation.y = Math.PI / 4; hip.position.set(0, B + 10.75 + 0.65, 0); G.add(hip);
  box(G, 4.9, 0.18, 4.9, flat(enemy ? "#3a3236" : "#4a5260", 0.5), 0, B + 12.05, 0);
  for (const s of [-1, 1]) { box(G, 4.9, 0.08, 0.08, steel, 0, B + 13.1, s * 2.4); box(G, 0.08, 0.08, 4.9, steel, s * 2.4, B + 13.1, 0); }
  for (let k = -2; k <= 2; k += 1) for (const s of [-1, 1]) { cyl(G, 0.04, 0.04, 0.9, steel, k * 1.1, B + 12.23, s * 2.4, 5); cyl(G, 0.04, 0.04, 0.9, steel, s * 2.4, B + 12.23, k * 1.1, 5); }
  const dish = new THREE.Group(); dish.position.set(0, B + 12.23, 0); G.add(dish);
  cyl(dish, 1.2, 1.4, 0.9, darkS, 0, 0, 0, 18); box(dish, 1.3, 2.4, 1.3, steel, 0, 0.9, 0, 0.1);
  const W = 14, AH = 4.4, f = 5, rg = new THREE.PlaneGeometry(W, AH, 28, 6), P = rg.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < P.count; k++) { const px = P.getX(k); P.setZ(k, (px * px) / (4 * f)); } rg.computeVertexNormals();
  const mt = once("antTex", () => canvasTex(512, 160, (c) => { c.fillStyle = "#eef1f5"; c.fillRect(0, 0, 512, 160); c.strokeStyle = "#8a94a4"; c.lineWidth = 2;
    for (let xx = 0; xx <= 512; xx += 16) { c.beginPath(); c.moveTo(xx, 0); c.lineTo(xx, 160); c.stroke(); } for (let yy = 0; yy <= 160; yy += 16) { c.beginPath(); c.moveTo(0, yy); c.lineTo(512, yy); c.stroke(); }
    c.lineWidth = 10; c.strokeStyle = "#5a6272"; c.strokeRect(0, 0, 512, 160); }));
  const refl = mesh(rg, new THREE.MeshStandardMaterial({ map: mt, roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide })); refl.position.set(0, 4.3, -0.4); refl.rotation.x = -0.16; dish.add(refl);
  for (const sx of [-1, 1]) { const arm = box(dish, 0.22, 0.22, 4.4, darkS, sx * 3.2, 2.6, 0.4); arm.rotation.y = sx * 0.62; arm.rotation.x = 0.35; }
  const boom = cyl(dish, 0.09, 0.09, 4.6, steel, 0, 0, 0, 8); boom.rotation.x = Math.PI / 2 - 0.12; boom.position.set(0, 3.1, 2.2);
  box(dish, 0.9, 0.7, 0.8, darkS, 0, 3.0, 4.3, 0.1);
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff3a2a" })); bl.position.set(0, 6.7, 0.2); dish.add(bl);
  // operations hut with a flat roof, an air unit and a whip aerial
  const ht = canvasTex(128, 64, (c) => { c.fillStyle = wallC; c.fillRect(0, 0, 128, 64); c.fillStyle = trimC; c.fillRect(0, 0, 128, 6);
    for (const xx of [12, 44]) { c.fillStyle = "#5d8fbf"; c.fillRect(xx, 18, 20, 16); c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(xx, 18, 20, 16); } c.fillStyle = trimC; c.fillRect(86, 22, 16, 42); });
  box(G, 9, 3.6, 6, new THREE.MeshStandardMaterial({ map: ht, roughness: 0.8 }), -9.5, B, 8); box(G, 9.4, 0.3, 6.4, flat(trimC, 0.5), -9.5, B + 3.6, 8);
  const hs = new THREE.Shape(); hs.moveTo(-3.6, 0); hs.lineTo(0, 2.0); hs.lineTo(3.6, 0); hs.lineTo(-3.6, 0);
  const hg = new THREE.ExtrudeGeometry(hs, { depth: 10.0, bevelEnabled: false }); hg.rotateY(Math.PI / 2); hg.translate(-14.5, B + 3.9, 8); G.add(mesh(hg, roofM));
  box(G, 0.7, 1.6, 0.7, flat("#b4573e", 0.8), -11.8, B + 4.6, 6.6); cyl(G, 0.04, 0.04, 6, darkS, -6, B + 3.95, 10.2, 5);
  // sandbags round the tower foot
  const bagG = new THREE.SphereGeometry(1, 10, 6), bm = new THREE.MeshStandardMaterial({ color: "#c2b07e", roughness: 0.95 }), ring = new THREE.InstancedMesh(bagG, bm, 96);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(); let n = 0;
  for (let l = 0; l < 3; l++) for (let k = 0; k < 32; k++) { const a = (k + l * 0.5) / 32 * Math.PI * 2; if (Math.abs(a - 1.9) < 0.3) continue; Q.setFromEuler(E.set(0, -a, 0));
    ring.setMatrixAt(n++, M.compose(Pv.set(Math.cos(a) * 6.2, B + 0.22 + l * 0.4, Math.sin(a) * 6.2), Q, S.set(0.42, 0.22, 0.68))); }
  ring.count = n; ring.castShadow = ring.receiveShadow = true; G.add(ring);
  // a fence round the pad: posts and two rails, a gate gap
  const post = flat("#8a8e96", 0.5);
  for (const [ax, az, bx, bz] of [[-15, -15, 15, -15], [15, -15, 15, 15], [15, 15, 3, 15], [-3, 15, -15, 15], [-15, 15, -15, -15]]) {
    const L = Math.hypot(bx - ax, bz - az), a = -Math.atan2(bz - az, bx - ax);
    for (const yy of [1.0, 1.9]) { const r2 = box(G, L, 0.06, 0.06, post, (ax + bx) / 2, B + yy, (az + bz) / 2); r2.rotation.y = a; }
    const nn = Math.ceil(L / 3); for (let i = 0; i <= nn; i++) cyl(G, 0.06, 0.06, 2.1, post, ax + ((bx - ax) * i) / nn, B, az + ((bz - az) * i) / nn, 5); }
  // the flag
  cyl(G, 0.08, 0.1, 9, flat("#d8dce2", 0.4), 11, B, -10, 8);
  const fg = new THREE.PlaneGeometry(2.8, 1.7, 12, 2); const FP = fg.attributes.position as THREE.BufferAttribute; for (let k = 0; k < FP.count; k++) FP.setZ(k, 0.18 * Math.sin((FP.getX(k) + 1.4) * 2.4)); fg.computeVertexNormals();
  const ftx = canvasTex(256, 160, (c) => { c.fillStyle = flagC; c.fillRect(0, 0, 256, 160);
    if (enemy) { c.fillStyle = "#1e1a1e"; c.fillRect(0, 60, 256, 40); c.fillStyle = "#f2c230"; c.beginPath(); c.arc(70, 80, 30, 0, 7); c.fill(); c.fillStyle = "#1e1a1e"; c.beginPath(); c.arc(80, 80, 24, 0, 7); c.fill(); }
    else { c.fillStyle = "#fff"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 18 : 44; c.lineTo(128 + Math.cos(a) * rr, 80 + Math.sin(a) * rr); } c.fill(); } });
  const fl = mesh(fg, new THREE.MeshStandardMaterial({ map: ftx, side: THREE.DoubleSide, roughness: 0.8 })); fl.position.set(12.45, B + 8.0, -10); G.add(fl);
  // the flag ripples: travelling waves that grow toward the free end
  const wave = (t: number) => { for (let k = 0; k < FP.count; k++) { const u = (FP.getX(k) + 1.4) / 2.8, yy = FP.getY(k);
      FP.setZ(k, u * (0.32 * Math.sin(u * 7.5 - t * 7.0) + 0.1 * Math.sin(u * 13 - t * 11 + yy * 2)) + 0.12 * u); }
    FP.needsUpdate = true; fg.computeVertexNormals(); };
  return { G, dish, wave };
}
/** the radar tower: lattice legs, a platform, and a dish that turns (dish.rotation.y = t * speed) */
export function radarTower(p: THREE.Object3D, x: number, y: number, z: number, h = 16) {
  const G = new THREE.Group(); G.position.set(x, y, z); p.add(G);
  const steel = flat("#c8ccd4", 0.5), red = flat("#d23a2e", 0.55);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = cyl(G, 0.18, 0.28, h, a * b > 0 ? steel : red, a * 1.6, 0, b * 1.6, 8); l.rotation.set(-b * 0.05, 0, a * 0.05); }
  for (let k = 1; k < 5; k++) for (const s of [-1, 1]) { const bar = box(G, 3.4 - k * 0.1, 0.14, 0.14, steel, 0, (h * k) / 5, s * 1.55); bar.rotation.z = s * 0.5; const b2 = box(G, 0.14, 0.14, 3.4 - k * 0.1, steel, s * 1.55, (h * k) / 5, 0); b2.rotation.x = s * 0.5; }
  box(G, 4.4, 0.4, 4.4, flat("#5c6676", 0.6), 0, h, 0);
  const dish = new THREE.Group(); dish.position.set(0, h + 0.4, 0); G.add(dish);
  cyl(dish, 0.4, 0.5, 1.6, steel, 0, 0, 0, 10);
  const bowl = mesh(new THREE.SphereGeometry(4, 28, 12, 0, Math.PI * 2, 0, 0.75), new THREE.MeshStandardMaterial({ color: "#f2f4f8", roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }));
  bowl.rotation.x = -Math.PI / 2 + 0.25; bowl.position.set(0, 3.2, -1.2); bowl.scale.set(1.3, 0.9, 0.9); dish.add(bowl);
  cyl(dish, 0.08, 0.08, 3.2, red, 0, 1.6, 0.6, 6).rotation.x = 0.5;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), red); ball.position.set(0, 3.0, 1.8); dish.add(ball);
  return { G, dish };
}
// ------------------------------------------------------------------ the far hill towns
type P3 = [number, number, number];
type Fr = (x: number, y: number, z: number) => P3;
/** a local frame: x along a building's width, z out of its front, turned by ang about y, scaled by s, y from y0 */
const frame = (cx: number, cz: number, ang: number, s = 1, y0 = 0): Fr => { const ca = Math.cos(ang), sa = Math.sin(ang); return (x, y, z) => [cx + s * (x * ca + z * sa), y0 + s * y, cz + s * (z * ca - x * sa)]; };
/** a little mesh builder: flat quads and triangles with uvs and vertex colours, all merged into one geometry */
const mesher = () => {
  const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  const put = (p: P3, u: number[], c: THREE.Color) => { P.push(p[0], p[1], p[2]); N.push(n.x, n.y, n.z); U.push(u[0], u[1]); C.push(c.r, c.g, c.b); };
  const tri = (a: P3, b: P3, c: P3, ua: number[], ub: number[], uc: number[], ca: THREE.Color, cb = ca, cc = ca) => {
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); n.crossVectors(e1, e2); if (n.lengthSq() < 1e-10) return; n.normalize();
    put(a, ua, ca); put(b, ub, cb); put(c, uc, cc); };
  const quad = (a: P3, b: P3, c: P3, d: P3, u: number[][], k: THREE.Color | THREE.Color[]) => { const cs = Array.isArray(k) ? k : [k, k, k, k];
    tri(a, b, c, u[0], u[1], u[2], cs[0], cs[1], cs[2]); tri(a, c, d, u[0], u[2], u[3], cs[0], cs[2], cs[3]); };
  /** merge a ready geometry (domes, cones, drums) with one uv and one colour */
  const add = (g0: THREE.BufferGeometry, m: THREE.Matrix4, c: THREE.Color, uv: number[]) => { const g = g0.index ? g0.toNonIndexed() : g0, gp = g.attributes.position, gn = g.attributes.normal; nm.getNormalMatrix(m);
    for (let i = 0; i < gp.count; i++) { v.fromBufferAttribute(gp, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(uv[0], uv[1]); C.push(c.r, c.g, c.b); } };
  const build = (mat: THREE.Material) => { const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
    g.computeBoundingSphere(); const o = new THREE.Mesh(g, mat); o.castShadow = false; return o; };
  return { tri, quad, add, build };
};
type Mesher = ReturnType<typeof mesher>;
const boxIn = (M: Mesher, F: Fr, x: number, y: number, z: number, w: number, h: number, d: number, c: THREE.Color, uv: number[]) => {
  const X0 = x - w / 2, X1 = x + w / 2, Y1 = y + h, Z0 = z - d / 2, Z1 = z + d / 2, u = [uv, uv, uv, uv];
  M.quad(F(X0, y, Z1), F(X1, y, Z1), F(X1, Y1, Z1), F(X0, Y1, Z1), u, c); M.quad(F(X1, y, Z1), F(X1, y, Z0), F(X1, Y1, Z0), F(X1, Y1, Z1), u, c);
  M.quad(F(X1, y, Z0), F(X0, y, Z0), F(X0, Y1, Z0), F(X1, Y1, Z0), u, c); M.quad(F(X0, y, Z0), F(X0, y, Z1), F(X0, Y1, Z1), F(X0, Y1, Z0), u, c);
  M.quad(F(X0, Y1, Z1), F(X1, Y1, Z1), F(X1, Y1, Z0), F(X0, Y1, Z0), u, c); };

/** the facade atlas: 8 x 4 cells, each one bay of one storey (or a round window, a clock ...). The plaster is left
 *  transparent and takes each house's own colour in the shader; frames, shutters, doors, flowers and stone keep theirs.
 *    row 0: shuttered windows (green, blue, red, sage, teal), arched windows with flower boxes (red, pink), a French window
 *    row 1: French window (blue), a pair of small windows, a window with a pediment, a small window with yellow shutters,
 *           blank plaster, an arrow slit, a belfry, a clock
 *    row 2: doors (brown, green, blue, red), ground windows with flower boxes (green, blue), two shopfronts
 *    row 3: an arched gateway, a church portal, stone, a round window, an attic window, a rose window, a plain ground
 *           floor, an arched window with an iron balconette */
const FAC = { BLANK: 12, SLIT: 13, BELFRY: 14, CLOCK: 15, GATE: 24, PORTAL: 25, STONE: 26, OCULUS: 27, ATTIC: 28, ROSE: 29, GPLAIN: 30 };
const facadeAtlas = () => once("facAtlas", () => {
  const S = 128, FR = "#fbf2df", IRON = "#2f2a32";
  const t = canvasTex(8 * S, 4 * S, (g) => {
    const at = (k: number, f: () => void) => { g.save(); g.translate((k % 8) * S, Math.floor(k / 8) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); f(); g.restore(); };
    const R = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const archP = (x: number, y: number, w: number, h: number) => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); };
    const shade = (x: number, y: number, w: number, h: number) => R(x + 3, y + 3, w, h, "rgba(70,40,20,0.16)");
    const glass = (x: number, y: number, w: number, h: number, arch = false) => {
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "#77a0cc"); gr.addColorStop(1, "#2c3d66"); g.fillStyle = gr;
      if (arch) { archP(x, y, w, h); g.fill(); } else g.fillRect(x, y, w, h);
      const top = arch ? y + w / 2 : y; R(x + w / 2 - 2, top, 4, y + h - top, FR); R(x, y + h * 0.52, w, 4, FR);
      R(x + 4, top + 3, 4, h * 0.28, "rgba(255,255,255,0.4)"); };
    const shut = (x: number, y: number, w: number, h: number, c: string) => { R(x, y, w, h, c); for (let yy = y + 5; yy < y + h - 4; yy += 6) R(x + 3, yy, w - 6, 2, "rgba(0,0,0,0.22)");
      g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2); };
    const sill = (x: number, y: number, w: number) => { R(x + 2, y + 7, w - 4, 5, "rgba(70,40,20,0.2)"); R(x, y, w, 7, FR); };
    const flowers = (x: number, y: number, w: number, c: string) => { R(x, y, w, 9, "#8e5532"); for (let i = 0; i < w / 5 - 1; i++) { g.fillStyle = i % 3 ? c : "#4f9a3a"; g.beginPath(); g.arc(x + 4 + i * 5, y - 1 - (i % 2) * 3, 3.4, 0, 7); g.fill(); } };
    const rail = (x: number, y: number, w: number, h: number) => { R(x, y + h, w, 4, "rgba(70,40,20,0.2)"); R(x, y, w, 3, IRON); R(x, y + h - 3, w, 3, IRON); for (let xx = x + 3; xx < x + w - 2; xx += 6) R(xx, y, 2, h, IRON); };
    const plinth = () => { R(0, 114, S, 14, "#d3bf98"); R(0, 114, S, 2, "rgba(90,60,30,0.3)"); };
    const shutW = (c: string) => () => { shade(38, 20, 52, 82); shut(14, 20, 24, 82, c); shut(90, 20, 24, 82, c); R(38, 20, 52, 82, FR); glass(44, 26, 40, 70); sill(32, 102, 64); };
    const archW = (fc: string) => () => { g.fillStyle = "rgba(70,40,20,0.16)"; archP(39, 17, 56, 88); g.fill(); g.fillStyle = FR; archP(36, 14, 56, 88); g.fill(); glass(43, 21, 42, 78, true); R(59, 9, 10, 12, FR); flowers(32, 102, 64, fc); };
    const french = (c: string) => () => { shut(22, 14, 22, 98, c); shut(84, 14, 22, 98, c); R(44, 12, 40, 102, FR); glass(49, 17, 30, 95); rail(32, 80, 64, 32); R(28, 112, 72, 5, FR); };
    [["#3f8f5c"], ["#2f78a8"], ["#b0482e"], ["#7f9a46"], ["#2a7f7a"]].forEach(([c], k) => at(k, shutW(c)));
    at(5, archW("#e2453a")); at(6, archW("#f06aa8")); at(7, french("#3f8f5c")); at(8, french("#2f78a8"));
    at(9, () => { for (const x of [18, 74]) { shade(x, 30, 36, 62); R(x, 30, 36, 62, FR); glass(x + 5, 35, 26, 52); sill(x - 4, 92, 44); } });
    at(10, () => { shade(40, 34, 48, 70); g.fillStyle = FR; g.beginPath(); g.moveTo(30, 34); g.lineTo(64, 12); g.lineTo(98, 34); g.closePath(); g.fill(); R(40, 34, 48, 70, FR); glass(46, 40, 36, 58); sill(34, 104, 60); });
    at(11, () => { shut(28, 40, 20, 48, "#d9a23a"); shut(80, 40, 20, 48, "#d9a23a"); R(48, 38, 32, 52, FR); glass(53, 43, 22, 42); sill(44, 90, 40); });
    at(13, () => { g.fillStyle = FR; archP(52, 22, 24, 84); g.fill(); g.fillStyle = "#2a2430"; archP(57, 27, 14, 74); g.fill(); });
    at(14, () => { R(10, 104, 108, 8, FR); for (const x of [16, 70]) { g.fillStyle = FR; archP(x, 10, 42, 96); g.fill(); g.fillStyle = "#2a2228"; archP(x + 6, 16, 30, 88); g.fill();
      g.fillStyle = "#e2ad3c"; g.beginPath(); g.moveTo(x + 10, 66); g.quadraticCurveTo(x + 11, 42, x + 21, 42); g.quadraticCurveTo(x + 31, 42, x + 32, 66); g.closePath(); g.fill(); R(x + 19, 36, 4, 7, "#e2ad3c"); } });
    at(15, () => { g.fillStyle = "#d9a63a"; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.fill();
      g.fillStyle = "#3a2a22"; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillRect(64 + Math.cos(a) * 42 - 2.5, 64 + Math.sin(a) * 42 - 2.5, 5, 5); }
      g.strokeStyle = "#3a2a22"; g.lineCap = "round"; g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 28); g.moveTo(64, 64); g.lineTo(90, 74); g.stroke(); });
    [["#8a5232"], ["#2f6e4a"], ["#2f5a8a"], ["#a83a2e"]].forEach(([c], k) => at(16 + k, () => { plinth(); g.fillStyle = "rgba(70,40,20,0.16)"; archP(39, 27, 56, 101); g.fill(); g.fillStyle = FR; archP(36, 24, 56, 104); g.fill();
      g.fillStyle = c; archP(42, 30, 44, 98); g.fill(); for (let x = 50; x < 86; x += 9) R(x, 54, 2, 74, "rgba(0,0,0,0.22)");
      g.fillStyle = "#2c3d66"; g.beginPath(); g.arc(64, 52, 20, Math.PI, 0); g.fill(); R(42, 52, 44, 3, FR); R(28, 120, 72, 8, "#bfae8a"); g.fillStyle = "#e8b63a"; g.beginPath(); g.arc(78, 90, 3, 0, 7); g.fill(); }));
    [["#3f8f5c"], ["#2f78a8"]].forEach(([c], k) => at(20 + k, () => { plinth(); shade(38, 26, 52, 74); shut(14, 26, 24, 74, c); shut(90, 26, 24, 74, c); R(38, 26, 52, 74, FR); glass(44, 32, 40, 62); flowers(32, 101, 64, "#e2453a"); }));
    [["#2f6a52", "#f2c94c"], ["#8c3a2c", "#2f5a8a"]].forEach(([wood, board], k) => at(22 + k, () => { plinth(); R(8, 10, 112, 22, board); R(26, 18, 76, 6, "rgba(255,248,230,0.85)");
      R(8, 36, 112, 84, wood); const gr = g.createLinearGradient(0, 42, 0, 108); gr.addColorStop(0, "#a8cce6"); gr.addColorStop(1, "#4f74a6"); g.fillStyle = gr; g.fillRect(14, 42, 34, 66); g.fillRect(80, 42, 34, 66);
      R(54, 42, 20, 78, "rgba(0,0,0,0.25)"); R(57, 46, 14, 30, "#7fa6cc");
      ["#f0a030", "#e04a3a", "#f2d04a", "#7ab040", "#f0a030"].forEach((fc, i) => { g.fillStyle = fc; for (const x0 of [16, 82]) { g.beginPath(); g.arc(x0 + 4 + i * 6.5, 102, 3.5, 0, 7); g.fill(); } }); }));
    at(24, () => { plinth(); g.fillStyle = FR; archP(22, 18, 84, 110); g.fill(); const gr = g.createLinearGradient(0, 30, 0, 128); gr.addColorStop(0, "#2a201e"); gr.addColorStop(1, "#5a4538"); g.fillStyle = gr; archP(30, 26, 68, 102); g.fill(); });
    at(25, () => { plinth(); g.fillStyle = FR; archP(24, 10, 80, 118); g.fill(); g.fillStyle = "#6a3a22"; archP(32, 18, 64, 110); g.fill(); R(63, 50, 2, 78, "rgba(0,0,0,0.35)");
      g.fillStyle = "#e2b040"; for (let y = 56; y < 124; y += 12) for (const x of [40, 52, 76, 88]) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); } });
    at(26, () => { R(0, 0, S, S, "#d0bb93"); for (let i = 0; i < 8; i++) { for (let x = (i % 2) * 16 - 16; x < S; x += 32) { R(x + 2, i * 16 + 2, 28, 12, `rgba(255,240,210,${0.08 + ((i * 7 + x) % 5) * 0.04})`); R(x, i * 16, 2, 16, "rgba(90,62,30,0.35)"); } R(0, i * 16, S, 2, "rgba(90,62,30,0.35)"); } });
    at(27, () => { g.fillStyle = FR; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill(); g.fillStyle = "#3a5288"; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill(); R(61, 30, 6, 68, FR); R(30, 61, 68, 6, FR); });
    at(28, () => { shade(34, 26, 60, 74); R(34, 26, 60, 74, FR); glass(41, 33, 46, 60); sill(28, 100, 72); });
    at(29, () => { g.fillStyle = FR; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = "#2f4a8a"; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillStyle = i % 2 ? "#d2553a" : "#e8b040"; g.beginPath(); g.arc(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 34, 10, 0, 7); g.fill();
        g.strokeStyle = FR; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); g.stroke(); }
      g.fillStyle = FR; g.beginPath(); g.arc(64, 64, 12, 0, 7); g.fill(); });
    at(30, plinth);
    at(31, () => { g.fillStyle = "rgba(70,40,20,0.16)"; archP(43, 13, 48, 102); g.fill(); g.fillStyle = FR; archP(40, 10, 48, 102); g.fill(); glass(46, 16, 36, 96, true); rail(28, 78, 72, 34); R(24, 112, 80, 5, FR); });
  });
  t.premultiplyAlpha = true; return t; });
/** uvs of an atlas cell (A bottom-left, B bottom-right, C top-right, D top-left); f < 1 uses only its lower part */
const cellUV = (k: number, f = 1) => { const c = k % 8, rw = Math.floor(k / 8), eu = 1.5 / 1024, ev = 1.5 / 512, u0 = c / 8 + eu, u1 = (c + 1) / 8 - eu, vb = 1 - (rw + 1) / 4 + ev, vt = vb + (1 / 4 - 2 * ev) * f;
  return [[u0, vb], [u1, vb], [u1, vt], [u0, vt]]; };
const BLANK_UV = [4.5 / 8, 1 - 1.5 / 4];
/** trims: plain white (x 0..64), an iron railing (64..128) and four striped awnings (128..256) */
const trimTex = () => once("trimTex", () => canvasTex(256, 128, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#2f2a32"; g.fillRect(64, 2, 64, 5); g.fillRect(64, 56, 64, 5); for (let x = 67; x < 128; x += 7) g.fillRect(x, 2, 2.5, 58);
  ["#d63c36", "#2f8f58", "#2f6cae", "#e88a2c"].forEach((c, k) => { for (let i = 0; i < 4; i++) { g.fillStyle = c; g.fillRect(128 + k * 32 + i * 8, 0, 4, 64); g.fillStyle = "#fbf1dc"; g.fillRect(132 + k * 32 + i * 8, 0, 4, 64); } }); }));
const PLAIN_UV = [32 / 256, 1 - 32 / 128], RAIL_UV = [[65 / 256, 0.5 + 1 / 128], [127 / 256, 0.5 + 1 / 128], [127 / 256, 1 - 1 / 128], [65 / 256, 1 - 1 / 128]];
const awnUV = (k: number) => { const u0 = (129 + k * 32) / 256, u1 = (159 + k * 32) / 256; return [[u0, 0.51], [u1, 0.51], [u1, 0.99], [u0, 0.99]]; };
/** barrel-tile courses, tinted per roof */
const roofTex = () => once("roofTex", () => { const t = canvasTex(128, 128, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, "rgba(60,20,10,0.24)"); gr.addColorStop(0.45, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(60,20,10,0.1)"); g.fillStyle = gr; g.fillRect(x, 0, 16, 128); }
  g.fillStyle = "rgba(60,20,10,0.2)"; for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 3); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const townMats = () => once("townMats", () => {
  const wall = new THREE.MeshStandardMaterial({ map: facadeAtlas(), vertexColors: true, roughness: 0.85 });
  // the atlas is premultiplied: where it is clear (plaster) the house colour shows, where it is painted the paint shows
  wall.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "vec4 txl = texture2D( map, vMapUv ); diffuseColor.rgb *= vColor * ( 1.0 - txl.a ) + txl.rgb;").replace("#include <color_fragment>", ""); };
  return { wall, roof: new THREE.MeshStandardMaterial({ map: roofTex(), vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }),
    trim: new THREE.MeshStandardMaterial({ map: trimTex(), vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }) }; });
const onionG = () => once("onionG", () => new THREE.LatheGeometry([[0, 0], [1, 0], [1.16, 0.16], [1.26, 0.4], [1.22, 0.64], [1.04, 0.88], [0.74, 1.08], [0.44, 1.26], [0.22, 1.44], [0.08, 1.62], [0, 1.72]].map(([x, y]) => new THREE.Vector2(x, y)), 18));
const TOWN_WALLS = ["#f7dca6", "#f8cc5c", "#f5a260", "#f6b48c", "#e57f52", "#ee8c80", "#e8aa3a", "#dcc27a", "#c5d684", "#f2963e", "#f0bc70", "#f3d090"];
const TOWN_ROOFS = ["#c8553a", "#d2653f", "#b94a34", "#dd7a45", "#c45f3e", "#a8442f", "#cf5a3c", "#c8553a", "#6a6f8a"];
const UPPER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 31, 0, 5];
/** a far hill town: on each hilltop of the strip x0..x1 (about z) a village heaped round the crest, rings of 2-5 storey
 *  plastered houses in warm colours (framed windows with shutters, arches, balconettes and flower boxes, doors and
 *  shopfronts at street level, a stone footing on the slope), gable, hipped and pyramid roofs in terracotta with
 *  chimneys, a few balconies and striped awnings, paved lanes, cypresses, and at the crest a church with a bell tower,
 *  an onion-domed tower by a palazzo, or a little castle with round towers. All of it is three merged meshes (walls on
 *  one painted facade atlas, roofs, trims) and one instanced mesh of cypresses, so it stays cheap. */
function city(p: THREE.Object3D, x0: number, x1: number, z: number, seed = 7) {
  const r = rng(seed), mats = townMats(), Wm = mesher(), Rm = mesher(), Tm = mesher();
  const tc = (h: string) => new THREE.Color(h), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  // the houses are modelled in metres (a bay is 4 m, a storey about 4.4 m) and the whole town is then blown up by TS, a
  // storybook scale, so that from the airfield its roofs and towers still show over the near hills
  const TS = 1.8, BW = 4, GH = 4.6, UH = 4.2, CREAM = tc("#f6ead2"), WHITE = tc("#ffffff"), PL4 = [PLAIN_UV, PLAIN_UV, PLAIN_UV, PLAIN_UV];
  type Blk = { L: Fr; Wd: number; Dp: number; yTop: number; ys: number[]; sh: (y: number) => THREE.Color; y0: number };
  /** the walls of a box building: per bay and storey one atlas cell, picked by cell(face, bay, level); face 0 front, 1 right, 2 back, 3 left */
  const block = (cx: number, cz: number, ang: number, nb: number, nd: number, lv: number, wall: THREE.Color, cell: (f: number, b: number, l: number) => number): Blk => {
    const L0 = frame(cx, cz, ang, TS), Wd = nb * BW, Dp = nd * BW;
    const hs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const q = L0((a * Wd) / 2, 0, (b * Dp) / 2); return H(q[0], q[2]); });
    const y0 = Math.max(...hs) + 0.8 * TS, L = frame(cx, cz, ang, TS, y0), ys = [(Math.min(...hs) - 1.5 * TS - y0) / TS, 0]; for (let k = 0; k < lv; k++) ys.push(ys[ys.length - 1] + (k ? UH : GH));
    const sh = (y: number) => wall.clone().multiplyScalar(0.8 + 0.2 * Math.min(1, Math.max(0, y / 16)));
    const F = [[-Wd / 2, Dp / 2, Wd / 2, Dp / 2, nb], [Wd / 2, Dp / 2, Wd / 2, -Dp / 2, nd], [Wd / 2, -Dp / 2, -Wd / 2, -Dp / 2, nb], [-Wd / 2, -Dp / 2, -Wd / 2, Dp / 2, nd]];
    F.forEach(([ax, az, bx, bz, n], f) => { for (let b = 0; b < n; b++) {
      const u0 = b / n, u1 = (b + 1) / n, px0 = ax + (bx - ax) * u0, pz0 = az + (bz - az) * u0, px1 = ax + (bx - ax) * u1, pz1 = az + (bz - az) * u1;
      for (let l = -1; l < lv; l++) { const ya = ys[l + 1], yb = ys[l + 2], c0 = sh(ya), c1 = sh(yb);
        Wm.quad(L(px0, ya, pz0), L(px1, ya, pz1), L(px1, yb, pz1), L(px0, yb, pz0), l < 0 ? cellUV(FAC.STONE, Math.min(1, (yb - ya) / GH)) : cellUV(cell(f, b, l)), [c0, c0, c1, c1]); } } });
    return { L, Wd, Dp, yTop: ys[ys.length - 1], ys, sh, y0 };
  };
  const decal = (F: Fr, x: number, yc: number, zf: number, w: number, h: number, k: number, c: THREE.Color) =>
    Wm.quad(F(x - w / 2, yc - h / 2, zf), F(x + w / 2, yc - h / 2, zf), F(x + w / 2, yc + h / 2, zf), F(x - w / 2, yc + h / 2, zf), cellUV(k), c);
  /** a roof on a block: "gw" gable with the ridge along the width, "gd" gable end to the front, "hip" hipped (a pyramid when square) */
  const roof = (b: Blk, kind: "gw" | "gd" | "hip", pitch: number, rc: THREE.Color, chim = 0, chimC = rc) => {
    const swap = kind === "gd" || (kind === "hip" && b.Dp > b.Wd), A = swap ? b.Dp : b.Wd, B = swap ? b.Wd : b.Dp, F: Fr = swap ? (x, y, z2) => b.L(z2, y, -x) : b.L;
    const o = Math.min(0.8, 0.7 / pitch), yT = b.yTop, yE = yT - o * pitch, yR = yT + (B / 2) * pitch, zf = B / 2 + o, s = Math.hypot(zf, yR - yE), uv = (x: number, y: number) => [x / 2.2, y / 1.6];
    const fascia = (a: P3, c: P3) => Tm.quad([a[0], a[1] - 0.4, a[2]] as P3, [c[0], c[1] - 0.4, c[2]] as P3, c, a, PL4, CREAM);
    let rx: number;
    if (kind === "hip") { rx = (A - B) / 2; const xa = A / 2 + o, u4 = [uv(0, 0), uv(2 * xa, 0), uv(xa + rx, s), uv(xa - rx, s)], u3 = [uv(0, 0), uv(2 * zf, 0), uv(zf, s)];
      Rm.quad(F(-xa, yE, zf), F(xa, yE, zf), F(rx, yR, 0), F(-rx, yR, 0), u4, rc); Rm.quad(F(xa, yE, -zf), F(-xa, yE, -zf), F(-rx, yR, 0), F(rx, yR, 0), u4, rc);
      Rm.tri(F(xa, yE, zf), F(xa, yE, -zf), F(rx, yR, 0), u3[0], u3[1], u3[2], rc); Rm.tri(F(-xa, yE, -zf), F(-xa, yE, zf), F(-rx, yR, 0), u3[0], u3[1], u3[2], rc);
      fascia(F(-xa, yE, zf), F(xa, yE, zf)); fascia(F(xa, yE, -zf), F(-xa, yE, -zf)); fascia(F(xa, yE, zf), F(xa, yE, -zf)); fascia(F(-xa, yE, -zf), F(-xa, yE, zf));
    } else { rx = A / 2; const xa = A / 2 + 0.5, u4 = [uv(0, 0), uv(2 * xa, 0), uv(2 * xa, s), uv(0, s)];
      Rm.quad(F(-xa, yE, zf), F(xa, yE, zf), F(xa, yR, 0), F(-xa, yR, 0), u4, rc); Rm.quad(F(xa, yE, -zf), F(-xa, yE, -zf), F(-xa, yR, 0), F(xa, yR, 0), u4, rc);
      const c0 = b.sh(yT), c1 = b.sh(yR);
      Wm.tri(F(A / 2, yT, B / 2), F(A / 2, yT, -B / 2), F(A / 2, yR, 0), BLANK_UV, BLANK_UV, BLANK_UV, c0, c0, c1); Wm.tri(F(-A / 2, yT, -B / 2), F(-A / 2, yT, B / 2), F(-A / 2, yR, 0), BLANK_UV, BLANK_UV, BLANK_UV, c0, c0, c1);
      fascia(F(-xa, yE, zf), F(xa, yE, zf)); fascia(F(xa, yE, -zf), F(-xa, yE, -zf)); }
    for (let i = 0; i < chim; i++) { const cx = (i ? -1 : 1) * A * (0.12 + r() * 0.2), cz = (r() < 0.5 ? -1 : 1) * B * (0.1 + r() * 0.12), yS = yR - Math.max(Math.abs(cz), Math.abs(cx) - rx) * pitch;
      boxIn(Tm, F, cx, yS - 0.8, cz, 1.2, yR + 1.4 - yS + 0.8, 1.2, chimC, PLAIN_UV); boxIn(Tm, F, cx, yR + 1.4, cz, 1.6, 0.35, 1.6, tc("#5b4a44"), PLAIN_UV); }
    return { yR, F, B, pitch };
  };
  const M4 = (x: number, y: number, z2: number, ry: number, sx: number, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));
  /** an octagonal drum, an onion dome and a spike on top of a square tower */
  const onion = (b: Blk, ang: number, dome: string) => { const y = b.yTop, rd = b.Wd * 0.4, [ox, , oz] = b.L(0, 0, 0), oct = once("oct", () => new THREE.CylinderGeometry(1, 1, 1, 8)), gold = tc("#e8b63a");
    const put = (g: THREE.BufferGeometry, M: Mesher, yl: number, ry: number, sx: number, sy: number, c: THREE.Color, uv: number[]) => { const q = b.L(0, yl, 0); M.add(g, M4(q[0], q[1], q[2], ry, sx * TS, sy * TS, sx * TS), c, uv); };
    put(oct, Tm, y + 0.3, ang + Math.PI / 8, b.Wd * 0.64, 0.6, CREAM, PLAIN_UV); put(oct, Wm, y + 3.0, ang + Math.PI / 8, rd, 4.8, b.sh(y + 3), BLANK_UV);
    for (let k = 0; k < 4; k++) decal(frame(ox, oz, ang + (k * Math.PI) / 2, TS, b.y0), 0, y + 3.1, rd * Math.cos(Math.PI / 8) + 0.15, 1.5, 3.4, FAC.SLIT, b.sh(y + 3));
    put(oct, Tm, y + 5.55, ang + Math.PI / 8, rd * 1.12, 0.5, CREAM, PLAIN_UV); put(onionG(), Tm, y + 5.8, 0, rd, rd, tc(dome), PLAIN_UV);
    put(once("spike", () => new THREE.ConeGeometry(0.22, 3.2, 8)), Tm, y + 5.8 + rd * 1.72 + 1.4, 0, 1, 1, gold, PLAIN_UV);
    put(once("ball", () => new THREE.SphereGeometry(1, 10, 8)), Tm, y + 5.8 + rd * 1.72 + 0.3, 0, 0.55, 0.55, gold, PLAIN_UV); };
  /** the landmark on a crest: 0 a church with a spire, 1 an onion-domed tower by a palazzo, 2 a castle keep with round towers, 3 a church with an onion tower */
  const landmark = (hx: number, hz: number, kind: number) => {
    const ang = (r() - 0.5) * 0.3, wall = tc(pick(["#f3e2c0", "#f1d49a", "#ecc79a", "#f4d6b0"])), rc = tc(pick(["#c8553a", "#b94a34", "#d2653f"]));
    if (kind === 0 || kind === 3) {
      const nave = block(hx, hz, ang, 3, 6, 3, wall, (f, bay, l) => (l === 0 ? (f === 0 && bay === 1 ? FAC.PORTAL : FAC.GPLAIN) : f === 1 || f === 3 ? (bay % 2 ? FAC.SLIT : FAC.BLANK) : FAC.BLANK));
      roof(nave, "gd", 0.85, rc); decal(nave.L, 0, nave.yTop - 2.5, nave.Dp / 2 + 0.25, 4.6, 4.6, FAC.ROSE, nave.sh(nave.yTop));
      const [tx, , tz] = nave.L(-nave.Wd / 2 - 4.6, 0, nave.Dp / 2 - 4.6);
      const tw = block(tx, tz, ang, 2, 2, 8, wall, (f, bay, l) => (l === 7 ? FAC.BELFRY : l === 0 || l === 6 ? FAC.GPLAIN : (l + bay + f) % 3 === 0 ? FAC.SLIT : FAC.BLANK));
      const [tcx, , tcz] = tw.L(0, 0, 0); for (const k of [0, 1]) decal(frame(tcx, tcz, ang - (k * Math.PI) / 2, TS, tw.y0), 0, (tw.ys[7] + tw.ys[8]) / 2, 4.25, 3.6, 3.6, FAC.CLOCK, tw.sh(tw.ys[7]));
      if (kind === 0) roof(tw, "hip", 2.6, tc(pick(["#2f8a7a", "#c8553a", "#5d6a8a"]))); else onion(tw, ang, pick(["#3d9a86", "#e0a43a"]));
    } else if (kind === 1) {
      const tw = block(hx - 10 * TS, hz, ang, 2, 2, 7, wall, (f, bay, l) => (l === 6 ? 31 : l === 0 ? (f === 0 && bay === 0 ? 16 : FAC.GPLAIN) : (l + bay) % 2 ? FAC.SLIT : FAC.BLANK));
      onion(tw, ang, pick(["#3d9a86", "#e0a43a", "#d2553a"]));
      const pw = tc(pick(["#e8a76a", "#f0bf7a", "#e9967a"])), [px, , pzz] = frame(hx - 10 * TS, hz, ang, TS)(15, 0, -1), pz = block(px, pzz, ang, 5, 3, 3, pw, (f, bay, l) => (l === 0 ? (f === 0 && bay === 2 ? FAC.GATE : 20) : 10));
      roof(pz, "hip", 0.5, rc, 2, pw);
    } else {
      const keep = block(hx, hz, ang, 3, 3, 6, wall, (f, bay, l) => (l === 0 ? (f === 0 && bay === 1 ? FAC.GATE : FAC.GPLAIN) : (bay + l) % 2 ? FAC.SLIT : FAC.BLANK));
      roof(keep, "hip", 1.3, tc(pick(["#5d6a8a", "#c8553a"])));
      for (const sx of [-1, 1]) { const [cx, , cz] = keep.L(sx * 13, 0, 1), d = 4 * TS, yc = keep.yTop + 3, at = (yl: number, dx = 0, dz = 0) => keep.L(sx * 13 + dx, yl, 1 + dz);
        const yb = (Math.min(H(cx - d, cz), H(cx + d, cz), H(cx, cz - d), H(cx, cz + d)) - 1.5 * TS - keep.y0) / TS, ht = yc - yb;
        const put = (g: THREE.BufferGeometry, M: Mesher, yl: number, sr: number, sy: number, c: THREE.Color, uv: number[]) => { const q = at(yl); M.add(g, M4(q[0], q[1], q[2], 0, sr * TS, sy * TS, sr * TS), c, uv); };
        put(once("rt", () => new THREE.CylinderGeometry(1, 1, 1, 14)), Wm, yb + ht / 2, 4.4, ht, keep.sh(yc - 6), BLANK_UV);
        for (const a of [-0.5, 0.2]) for (const yy of [yc - 6, yc - 15]) decal(frame(cx, cz, ang + a * sx, TS, keep.y0), 0, yy, 4.55, 1.5, 3.4, FAC.SLIT, keep.sh(yy));
        put(once("rtc", () => new THREE.CylinderGeometry(1, 1, 1, 14)), Tm, yc + 0.3, 5, 0.6, CREAM, PLAIN_UV);
        put(once("cone", () => new THREE.ConeGeometry(1, 1, 14)), Tm, yc + 5.2, 5.5, 9.6, tc("#c8463a"), PLAIN_UV);
        put(once("pole", () => new THREE.CylinderGeometry(0.12, 0.12, 1, 6)), Tm, yc + 11.5, 1, 3.4, tc("#3a3236"), PLAIN_UV);
        Tm.tri(at(yc + 13.1), at(yc + 11.9), at(yc + 12.5, 2.6, 0.4), PLAIN_UV, PLAIN_UV, PLAIN_UV, tc("#e8b63a"));
        // a curtain wall from the tower to the keep, with merlons
        const [wx, , wz] = keep.L(sx * 8.5, 0, 1), wyl = (Math.min(H(wx - 3 * TS, wz), H(wx + 3 * TS, wz)) - 1.5 * TS - keep.y0) / TS, wh = keep.ys[3] + 1.5 - wyl, q = keep.L(sx * 8.5, wyl + wh / 2, 1);
        Wm.add(once("bx", () => new THREE.BoxGeometry(1, 1, 1)), M4(q[0], q[1], q[2], ang, 6 * TS, wh * TS, 2.6 * TS), keep.sh(keep.ys[2]), BLANK_UV);
        for (let k = 0; k < 3; k++) boxIn(Tm, keep.L, sx * (6.6 + k * 1.9), wyl + wh, 1, 1.0, 1.0, 2.6, keep.sh(keep.ys[3]), PLAIN_UV); }
    }
  };
  /** one town house: walls, roof, chimneys, maybe a balcony or a shop with awnings */
  const house = (cx: number, cz: number, ang: number, nb: number, nd: number, lv: number) => {
    const wall = tc(pick(TOWN_WALLS)), rc = tc(pick(TOWN_ROOFS)), up = pick(UPPER), top = r() < 0.3 ? pick([9, 11, 28]) : up;
    const door = 16 + Math.floor(r() * 4), win = 20 + Math.floor(r() * 2), shop = r() < 0.3, shopC = r() < 0.5 ? 22 : 23, gate = r() < 0.1, db = Math.floor(r() * nb);
    const party = [r() < 0.45, r() < 0.45], sideUp = r() < 0.5 ? up : pick([9, 11, FAC.BLANK]), blank = new Set<number>(); for (let i = 0; i < 2; i++) if (r() < 0.3) blank.add(Math.floor(r() * nb * lv));
    const b = block(cx, cz, ang, nb, nd, lv, wall, (f, bay, l) => {
      if (l === 0) return f === 0 ? (bay === db ? (gate ? FAC.GATE : door) : shop ? shopC : win) : f === 2 ? (bay === 0 ? door : bay % 2 ? win : FAC.GPLAIN) : party[f >> 1] ? FAC.GPLAIN : bay % 2 ? win : FAC.GPLAIN;
      const u = l === lv - 1 ? top : up; if (f === 0 || f === 2) return blank.has(bay * lv + l) ? FAC.BLANK : u; return party[f >> 1] ? FAC.BLANK : sideUp; });
    const q = r(), kind = lv >= 4 && nb === nd && q < 0.6 ? "hip" : q < 0.45 ? "gw" : q < 0.72 ? "gd" : "hip";
    const pitch = kind === "hip" && nb === nd ? 0.9 + r() * 0.5 : kind === "gd" ? 0.8 + r() * 0.25 : 0.55 + r() * 0.3;
    roof(b, kind, pitch, rc, 1 + (r() < 0.4 ? 1 : 0), r() < 0.5 ? wall : tc("#b95a3c"));
    if (kind === "gd" && (b.Wd / 2) * pitch > 3.4) decal(b.L, 0, b.yTop + (b.Wd / 2) * pitch * 0.36, b.Dp / 2 + 0.25, 2.6, 2.6, r() < 0.5 ? FAC.OCULUS : FAC.ATTIC, b.sh(b.yTop));
    if (shop) { const ak = Math.floor(r() * 4); for (let i = 0; i < nb; i++) { if (i === db) continue; const xa = -b.Wd / 2 + i * BW + 0.25, xb = xa + BW - 0.5, yA = b.ys[2] - 1.1, zf = b.Dp / 2;
      Tm.quad(b.L(xa, yA - 0.95, zf + 1.6), b.L(xb, yA - 0.95, zf + 1.6), b.L(xb, yA, zf + 0.05), b.L(xa, yA, zf + 0.05), awnUV(ak), WHITE);
      Tm.quad(b.L(xa, yA - 1.35, zf + 1.6), b.L(xb, yA - 1.35, zf + 1.6), b.L(xb, yA - 0.95, zf + 1.6), b.L(xa, yA - 0.95, zf + 1.6), awnUV(ak), WHITE); } }
    else if (lv >= 3 && r() < 0.35) { const l = r() < 0.5 ? 1 : lv - 2, yb = b.ys[l + 1], zf = b.Dp / 2, xa = -b.Wd / 2 + 0.6, xb = b.Wd / 2 - 0.6, rc2 = b.sh(yb + 0.6);
      boxIn(Tm, b.L, 0, yb - 0.3, zf + 0.6, xb - xa, 0.3, 1.2, CREAM, PLAIN_UV);
      Tm.quad(b.L(xa, yb, zf + 1.2), b.L(xb, yb, zf + 1.2), b.L(xb, yb + 1.15, zf + 1.2), b.L(xa, yb + 1.15, zf + 1.2), RAIL_UV, rc2);
      Tm.quad(b.L(xa, yb, zf), b.L(xa, yb, zf + 1.2), b.L(xa, yb + 1.15, zf + 1.2), b.L(xa, yb + 1.15, zf), RAIL_UV, rc2);
      Tm.quad(b.L(xb, yb, zf + 1.2), b.L(xb, yb, zf), b.L(xb, yb + 1.15, zf), b.L(xb, yb + 1.15, zf + 1.2), RAIL_UV, rc2); }
  };
  /** paved lanes and squares under a village: an ellipse of flat stone following the ground */
  const pave = (hx: number, hz: number, ax: number, az: number) => { const NA = 48, NR = 10, pc = tc("#d8c6a0");
    const pt = (i: number, j: number): P3 => { const a = (j / NA) * Math.PI * 2, f = (i / NR) * (1 + 0.1 * Math.sin(3 * a + hx) + 0.06 * Math.sin(7 * a + hz)), x = hx + Math.cos(a) * ax * f, z2 = hz + Math.sin(a) * az * f; return [x, H(x, z2) + 0.7, z2]; };
    for (let j = 0; j < NA; j++) { Tm.tri(pt(0, 0), pt(1, j + 1), pt(1, j), PLAIN_UV, PLAIN_UV, PLAIN_UV, pc); for (let i = 1; i < NR; i++) Tm.quad(pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j), PL4, pc); } };
  // the hilltops along the strip: the highest ground, at least 230 m apart
  const cand: number[][] = []; for (let x = x0 + 80; x <= x1 - 80; x += 10) for (let zz = z - 50; zz <= z + 30; zz += 10) cand.push([x, zz, H(x, zz) - Math.abs(zz - z) * 0.05]);
  cand.sort((a, b) => b[2] - a[2]); const hubs: number[][] = [];
  for (const c of cand) { if (hubs.length >= Math.max(2, Math.floor((x1 - x0) / 300))) break; if (hubs.every((h) => Math.abs(h[0] - c[0]) > 300)) hubs.push(c); }
  hubs.sort((a, b) => a[0] - b[0]);
  const cyp: number[][] = [], SX = 1.45;
  hubs.forEach(([hx, hz], hi) => {
    const room = Math.min(170, ...hubs.filter((_, j) => j !== hi).map((h) => Math.abs(h[0] - hx) / 2 - 10)), rMax = Math.min((56 + r() * 16) * TS, room / SX);
    pave(hx, hz, (rMax + 5 * TS) * SX, rMax + 5 * TS);
    landmark(hx, hz, (hi + seed) % 4);
    for (let rho = 30 * TS, ring = 0; rho <= rMax; rho += 14 * TS, ring++) {
      const a0 = r() * 6.28;
      for (let a = a0; a < a0 + Math.PI * 2 - 0.08; ) {
        const nb = 2 + Math.floor(r() * 3), nd = 2 + (r() < 0.35 ? 1 : 0), dl = Math.hypot(Math.sin(a) * rho * SX, Math.cos(a) * rho), da = (nb * BW + 0.8 + r() * 2.4) * TS / dl, am = a + da / 2;
        a += da; const x = hx + Math.cos(am) * rho * SX, zz = hz + Math.sin(am) * rho;
        if (zz < z - 130 || zz > z + 110 || x < x0 - 40 || x > x1 + 40) continue;
        if (r() < 0.1) { cyp.push([x, zz]); continue; }   // a garden with a cypress
        const lv = Math.max(2, Math.min(5, Math.round(4.8 - ring * 1.0 + (r() - 0.5) * 1.5)));
        house(x, zz, Math.atan2(Math.cos(am) / SX, Math.sin(am)) + (r() - 0.5) * 0.12, nb, nd, lv);
      }
    }
    for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = rMax + (8 + r() * 8) * TS; cyp.push([hx + Math.cos(a) * d * SX, hz + Math.sin(a) * d]); }
  });
  p.add(Wm.build(mats.wall), Rm.build(mats.roof), Tm.build(mats.trim));
  if (cyp.length) { const im = new THREE.InstancedMesh(once("cypG", () => new THREE.IcosahedronGeometry(1, 1)), once("cypM", () => windy(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), 0.03, 1.2, -1)), cyp.length * 2);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color(); let n = 0;
    for (const [x, zz] of cyp) for (let k = 0; k < (r() < 0.6 ? 2 : 1); k++) { const s = (0.9 + r() * 0.5) * TS, px = x + k * 2.8 * TS, pz = zz + (r() - 0.5) * 2 * TS;
      im.setMatrixAt(n, M.compose(P.set(px, H(px, pz) + 4.4 * s, pz), Q, S.set(1.5 * s, 5 * s, 1.5 * s))); im.setColorAt(n++, C.set(pick(["#2d5e34", "#356b3a", "#28553a", "#3a7040"]))); }
    im.count = n; im.computeBoundingSphere(); p.add(im); }
}
/** round blossom beds (instanced balls in red, pink, white, yellow, magenta) along a line */
export function flowerBed(p: THREE.Object3D, x0: number, z0: number, x1: number, z1: number, width: number, n: number, seed = 2) {
  const r = rng(seed), cols = ["#e8323c", "#ff6ab0", "#ffffff", "#ffd23a", "#d94ad6", "#ffffff", "#ff8a3a"];
  const geo = new THREE.IcosahedronGeometry(1, 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
  const per: number[][][] = cols.map(() => []);
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
  for (let i = 0; i < n; i++) { const u = r(), v = (r() - 0.5) * width, x = x0 + dx * u + nx * v, z = z0 + dz * u + nz * v; per[Math.floor(r() * cols.length)].push([x, z, 0.28 + r() * 0.2]); }
  per.forEach((pts, ci) => { if (!pts.length) return; const im = new THREE.InstancedMesh(geo, windy(new THREE.MeshStandardMaterial({ color: cols[ci], roughness: 0.7 }), 0.09, 2.6, -1), pts.length);
    pts.forEach(([x, z, s], i) => im.setMatrixAt(i, M.compose(P.set(x, H(x, z) + 0.35 + s * 0.6, z), Q, S.set(s, s * 0.85, s)))); im.castShadow = true; p.add(im); });
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(L, 0.5, width + 0.4), flat("#3f9a34", 0.8)); leaf.position.set((x0 + x1) / 2, 0.25, (z0 + z1) / 2); leaf.rotation.y = -Math.atan2(dz, dx); p.add(leaf);
}
/** a white rail fence on short posts */
export function whiteFence(p: THREE.Object3D, x0: number, z0: number, x1: number, z1: number) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = -Math.atan2(z1 - z0, x1 - x0), w = flat("#f6f6f2", 0.5), cap = flat("#e8b63a", 0.4);
  for (const y of [0.55, 0.95]) { const rail = box(p, L, 0.12, 0.08, w, (x0 + x1) / 2, y, (z0 + z1) / 2); rail.rotation.y = a; }
  const n = Math.ceil(L / 2.5); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; box(p, 0.16, 1.15, 0.16, w, x, 0, z); const c = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), cap); c.position.set(x, 1.2, z); p.add(c); }
}
/** a tall yellow street lamp (curved arm) */
export function lamp(p: THREE.Object3D, x: number, z: number, dir = 1) {
  const y = flat("#e8b63a", 0.35); cyl(p, 0.12, 0.16, 9, y, x, 0, z, 8);
  const arm = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 6, 12, Math.PI / 2), y); arm.position.set(x, 8.9, z + dir * 1.0); arm.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; p.add(arm);
  box(p, 0.4, 0.18, 1.0, y, x, 9.75, z + dir * 1.6);
}
/** golden wheat: dense instanced tufts (thin cones) over a field rectangle */
export function wheat(p: THREE.Object3D, x0: number, z0: number, x1: number, z1: number, n: number, seed = 4) {
  const r = rng(seed), geo = new THREE.ConeGeometry(0.34, 0.95, 6); geo.translate(0, 0.47, 0);
  const im = new THREE.InstancedMesh(geo, windy(new THREE.MeshStandardMaterial({ color: "#f2c430", roughness: 0.85 }), 0.2, 2.1), n), im2 = new THREE.InstancedMesh(geo, windy(new THREE.MeshStandardMaterial({ color: "#e2a81e", roughness: 0.85 }), 0.2, 2.1), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
  for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), s = 0.8 + r() * 0.5; Q.setFromEuler(E.set((r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3));
    (i % 2 ? im : im2).setMatrixAt(i >> 1, M.compose(P.set(x, H(x, z), z), Q, S.set(s, s, s))); }
  im.count = im2.count = n >> 1; im.receiveShadow = im2.receiveShadow = true; p.add(im, im2);
}
/** a big puffy cumulus: lumpy balls heaped on a flat base, merged into one mesh with a vertex-colour gradient
 *  (sunlit white tops, soft blue-grey bellies) so it reads like the painted clouds of the reference */
export function cloud(p: THREE.Object3D, x: number, y: number, z: number, s: number, seed: number) {
  const r = rng(seed), parts: THREE.BufferGeometry[] = [];
  const n = 18 + Math.floor(r() * 10);
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, v = r() * 2 - 1, rr = s * (0.3 + r() * 0.36) * (1 - 0.45 * Math.abs(u));
    const g = new THREE.IcosahedronGeometry(1, 3); const P = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < P.count; k++) { const vx = P.getX(k), vy = P.getY(k), vz = P.getZ(k); const w = 1 + 0.07 * Math.sin(vx * 5 + i) * Math.sin(vy * 4 + i * 2) + 0.05 * Math.sin(vz * 7 - i); P.setXYZ(k, vx * w, vy * w, vz * w); }
    g.scale(rr * 1.15, rr * 0.92, rr); g.translate(u * s * 1.6, Math.max(rr * 0.3, rr * (0.25 + r() * 0.95) * (1 - Math.abs(u) * 0.55)), v * s * 0.5);
    parts.push(g.toNonIndexed()); }
  const base = new THREE.CylinderGeometry(s * 1.45, s * 1.25, s * 0.16, 32, 1); base.scale(1, 1, 0.38); base.translate(0, s * 0.1, 0); parts.push(base.toNonIndexed());
  for (const g of parts) g.deleteAttribute("uv");
  const geo = mergeGeometries(parts); const P = geo.attributes.position as THREE.BufferAttribute, col = new Float32Array(P.count * 3);
  const lo = new THREE.Color("#d3ddef"), hi = new THREE.Color("#ffffff"), c = new THREE.Color();
  for (let k = 0; k < P.count; k++) { const t = Math.min(1, Math.max(0, (P.getY(k) - s * 0.05) / (s * 0.9))); c.copy(lo).lerp(hi, Math.pow(t, 0.6)); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));   // the parts keep their own smooth normals: no facets
  const m = once("cloudM", () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: new THREE.Color("#a2aec6"), emissiveIntensity: 0.6, fog: false }));
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.userData.x0 = x; p.add(o); return o;
}
function borderFence(p: THREE.Object3D) {
  const red = flat("#d23a2e", 0.6), white = flat("#f4f4f4", 0.6);
  for (let z = COURSE_Z - 260; z <= COURSE_Z + 260; z += 9) {
    const y = H(BORDER, z); for (let k = 0; k < 4; k++) cyl(p, 0.18, 0.18, 0.6, k % 2 ? white : red, BORDER, y + k * 0.6, z, 8);
  }
  const line = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 540), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75 }));
  line.rotation.x = -Math.PI / 2; line.position.set(BORDER, H(BORDER, COURSE_Z) + 0.5, COURSE_Z); p.add(line);
}

export function world(o: { trees?: number } = {}) {
  const G = new THREE.Group();
  G.add(terrain());
  // runway, taxiway, apron
  const rw = new THREE.Mesh(new THREE.PlaneGeometry(380, 26), new THREE.MeshStandardMaterial({ map: runwayTex(380), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  rw.rotation.x = -Math.PI / 2; rw.position.set(-10, 0.05, 0); rw.receiveShadow = true; G.add(rw);
  const ap = new THREE.Mesh(new THREE.PlaneGeometry(200, 62), new THREE.MeshStandardMaterial({ map: concrete(), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
  ap.rotation.x = -Math.PI / 2; ap.position.set(-20, 0.04, -46); ap.receiveShadow = true; G.add(ap);
  const tw = new THREE.Mesh(new THREE.PlaneGeometry(14, 16), new THREE.MeshStandardMaterial({ map: asphalt(), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -7 }));
  tw.rotation.x = -Math.PI / 2; tw.position.set(30, 0.045, -18); G.add(tw);
  // apron yellow guide line
  const yl = new THREE.Mesh(new THREE.PlaneGeometry(180, 0.5), new THREE.MeshBasicMaterial({ color: "#f2c230" })); yl.rotation.x = -Math.PI / 2; yl.position.set(-20, 0.06, -30); G.add(yl);
  hangar(G, -70, -98, 44, 34, 12, "#c9503e", "#5f7f4a", "7"); hangar(G, -18, -98, 40, 32, 11, "#d0623a", "#2f8a8a", "8");
  tower(G, 48, -84);
  const rt = radarStation(G, RADAR[0], 0, RADAR[2]);
  // flower meadows along the apron edge
  const fl = canvasTex(256, 256, (g) => { const r = rng(11); for (let i = 0; i < 700; i++) { g.fillStyle = ["#ffffff", "#ffe04a", "#ff6a8a", "#b07cff", "#ffffff"][Math.floor(r() * 5)]; g.beginPath(); g.arc(r() * 256, r() * 256, 1.5 + r() * 2, 0, 7); g.fill(); } });
  fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set(20, 2);
  for (const z of [-16, 17]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(360, 6), new THREE.MeshBasicMaterial({ map: fl, transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(-10, 0.07, z); G.add(m); }
  for (const z of [-17.5, 17.5]) { flowerBed(G, -190, z, 170, z, 2.4, 2600, z > 0 ? 5 : 6); whiteFence(G, -190, z + Math.sign(z) * 2.2, 170, z + Math.sign(z) * 2.2); }
  flowerBed(G, -120, -79.5, 80, -79.5, 2.0, 900, 9);
  for (let x = -170; x <= 160; x += 34) { lamp(G, x, -21.5, 1); lamp(G, x + 17, 21.5, -1); }
  wheat(G, -220, 24, 200, 70, 60000, 4); wheat(G, -240, -150, 200, -112, 50000, 7);
  const avoid = (x: number, z: number) => Math.hypot(x * 0.75, z) < 175 || Math.abs(z) < 40 && Math.abs(x) < 400;
  forest(G, o.trees ?? 2600, 5, woods(70, 70, avoid), 1.6);
  forest(G, 700, 6, (r) => { const x = -1100 + r() * 3400, z = -1300 + r() * 2900; return avoid(x, z) ? null : [x, z]; }, 1.7);
  hedges(G, -1000, 2100, -1200, 1500, avoid);
  bales(G, 140, avoid);
  const fr = rng(77); for (let i = 0; i < 26; i++) { const x = -1000 + fr() * 3000, z = -1100 + fr() * 2500; if (!avoid(x, z) && Math.abs(z - COURSE_Z) > 90) farm(G, x, z, fr() * 6.28); }
  const rotors: THREE.Object3D[] = [];
  for (const [x, z] of [[-420, 420], [-300, 520], [-180, 470], [620, -420], [760, -520], [880, -440], [1650, 650], [1780, 760]]) rotors.push(turbine(G, x, z, -0.4));
  city(G, -520, 420, -1150); city(G, 600, 1400, -900, 12);
  borderFence(G);
  const r = rng(3), clouds: THREE.Mesh[] = [];
  for (let i = 0; i < 46; i++) clouds.push(cloud(G, -1600 + r() * 4400, 220 + r() * 170, -1600 + r() * 3600, 55 + r() * 70, i + 1));
  // big ones low over the horizon south of the airfield (the reference's backdrop behind the characters)
  for (let i = 0; i < 9; i++) clouds.push(cloud(G, -700 + i * 170 + r() * 60, 120 + r() * 60, 700 + r() * 500, 70 + r() * 40, 100 + i));
  for (let i = 0; i < 7; i++) clouds.push(cloud(G, -700 + i * 200 + r() * 60, 130 + r() * 60, -900 - r() * 400, 70 + r() * 40, 200 + i));
  G.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) m.receiveShadow = true; });
  // airfield props: windsock, fuel truck, cones, crates, a tow tractor
  const socks: THREE.Mesh[] = []; const sock = new THREE.Group(); sock.position.set(60, 0, 26); G.add(sock); cyl(sock, 0.08, 0.1, 6, flat("#e8e8e8", 0.4), 0, 0, 0, 8);
  for (let k = 0; k < 5; k++) { const c = mesh(new THREE.CylinderGeometry(0.5 - k * 0.07, 0.43 - k * 0.07, 0.7, 14, 1, true), flat(k % 2 ? "#ffffff" : "#ff6a1a", 0.6)); c.rotation.z = Math.PI / 2 + 0.25; c.position.set(0.4 + k * 0.68, 5.7 - k * 0.17, 0); sock.add(c); socks.push(c); }
  fuelTruck(G, 18, -40, 0.5);
  for (const [cx, cz] of [[-48, -30], [-45, -30], [-42, -30], [10, -28], [13, -28], [-80, -34]]) { const cone = mesh(new THREE.ConeGeometry(0.28, 0.75, 14), flat("#ff6a1a", 0.5)); cone.position.set(cx, 0.375, cz); G.add(cone); box(G, 0.55, 0.06, 0.55, flat("#ff6a1a", 0.5), cx, 0, cz); }
  for (const [cx, cz, k] of [[-58, -70, 3], [-55, -72, 2], [24, -66, 4]]) for (let j = 0; j < k; j++) box(G, 1.2, 1.0, 1.2, flat(j % 2 ? "#6a8a4a" : "#7a9a54", 0.7), cx + (j % 2) * 1.3, Math.floor(j / 2) * 1.0, cz, 0.06);
  tug(G, -48, -40, -0.3);
  // runway edge lights, green threshold lights, red end lights, an approach light bar, PAPI lights and taxi signs
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, 0.45, 6), flat("#f2f2f2", 0.5), 200), lens = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 260);
  const M4 = new THREE.Matrix4(), LC = new THREE.Color(); let np = 0, nl = 0;
  const light = (x: number, z: number, c: string, hh = 0.45) => { post.setMatrixAt(np++, M4.makeTranslation(x, hh / 2, z)); lens.setMatrixAt(nl, M4.makeTranslation(x, hh + 0.08, z)); lens.setColorAt(nl++, LC.set(c)); };
  for (let x = -196; x <= 176; x += 12) for (const z of [-13.8, 13.8]) light(x, z, x > 120 ? "#ffd24a" : "#fffbe8");
  for (let z = -12; z <= 12; z += 2) { light(-199.6, z, "#3dff6a"); light(179.6, z, "#ff4030"); }
  for (let x = -206; x >= -290; x -= 12) { const hh = 1 + (-206 - x) * 0.02; for (const z of [-1, 0, 1]) light(x, z, "#fffbe8", hh); if (x === -230) for (let z = -9; z <= 9; z += 1.5) if (Math.abs(z) > 1.2) light(x, z, "#fffbe8", hh); }
  post.count = np; lens.count = nl; G.add(post, lens);
  for (let k = 0; k < 4; k++) { const pb = new THREE.Group(); pb.position.set(-150, 0, -18 - k * 2.2); G.add(pb); box(pb, 1.1, 0.6, 0.8, flat("#e8e8e8", 0.5), 0, 0.2, 0, 0.06);
    for (const lz of [-0.2, 0.2]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), new THREE.MeshBasicMaterial({ color: k < 2 ? "#ffffff" : "#ff3a2a" })); l.position.set(0.56, 0.5, lz); l.rotation.y = Math.PI / 2; pb.add(l); }
    cyl(pb, 0.05, 0.05, 0.2, flat("#9aa0a8", 0.4), -0.4, 0, 0, 6); cyl(pb, 0.05, 0.05, 0.2, flat("#9aa0a8", 0.4), 0.4, 0, 0, 6); }
  const sign = (x: number, z: number, ry: number, parts: [string, boolean][]) => {
    const meas = document.createElement("canvas").getContext("2d")!; meas.font = "bold 58px DejaVu Sans, Arial";
    const ws = parts.map(([txt]) => Math.max(110, Math.ceil(meas.measureText(txt).width) + 44)), W = ws.reduce((a, b) => a + b, 0);
    const t = canvasTex(W, 96, (g) => { let x0 = 0; parts.forEach(([txt, onBlack], i) => { const w = ws[i]; g.fillStyle = onBlack ? "#151515" : "#f2c230"; g.fillRect(x0, 0, w, 96);
      g.fillStyle = onBlack ? "#f2c230" : "#151515"; g.font = "bold 58px DejaVu Sans, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, x0 + w / 2, 52);
      if (onBlack) { g.strokeStyle = "#f2c230"; g.lineWidth = 4; g.strokeRect(x0 + 8, 8, w - 16, 80); } else if (i > 0) { g.fillStyle = "#151515"; g.fillRect(x0, 0, 3, 96); } x0 += w; }); });
    const sg = new THREE.Group(); sg.position.set(x, 0, z); sg.rotation.y = ry; G.add(sg); const w = (W / 96) * 0.9;
    const face = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), sideM = flat("#d8d8d8", 0.5);
    box(sg, w, 0.9, 0.3, [sideM, sideM, sideM, sideM, face, face], 0, 0.35, 0, 0.04);
    for (const sx of [-w / 2 + 0.2, w / 2 - 0.2]) cyl(sg, 0.05, 0.05, 0.35, flat("#9aa0a8", 0.4), sx, 0, 0, 6); };
  sign(22, -15.6, 0, [["A", true], ["←09", false], ["27→", false]]); sign(-96, -15.6, 0, [["B", true], ["09→", false]]); sign(44, -15.6, 0, [["A1", false], ["↑", false]]);
  sign(-150, 15.6, Math.PI, [["09", false], ["|", true], ["27", false]]);
  // a red fire truck with a ladder and a light bar, a chequered follow-me car, a baggage-cart train, fuel drums
  fireTruck(G, 64, -58, -0.4); const fm = followMe(G, 4, -27.5, 0);
  const carts = new THREE.Group(); carts.position.set(-108, 0, -38); carts.rotation.y = 0.6; G.add(carts);
  box(carts, 2.2, 1.2, 1.4, flat("#2f7a4a", 0.5), 0, 0.3, 0, 0.15); box(carts, 0.8, 0.9, 1.2, flat("#2a2f3a", 0.4), -0.5, 1.5, 0, 0.08);
  for (let k = 1; k <= 3; k++) { box(carts, 2.4, 0.2, 1.5, flat("#9aa0a8", 0.4), k * 3.0, 0.5, 0); for (let j = 0; j < 3; j++) box(carts, 0.7, 0.55, 0.9, flat(["#c8783a", "#3a6ac8", "#8a5ab0", "#d8b040"][(k + j) % 4], 0.6), k * 3.0 - 0.8 + j * 0.8, 0.7, (j % 2 - 0.5) * 0.3, 0.06);
    for (const wx of [-0.8, 0.8]) for (const wz of [-0.7, 0.7]) { const wh = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.15, 10), flat("#222228", 0.6)); wh.rotation.x = Math.PI / 2; wh.position.set(k * 3.0 + wx, 0.25, wz); carts.add(wh); } }
  for (let i = 0; i < 9; i++) { const dr = cyl(G, 0.3, 0.3, 0.9, flat(["#2f6aa8", "#c8322a", "#2f8a4a"][i % 3], 0.45), 30 + (i % 3) * 0.66, 0, -72 + Math.floor(i / 3) * 0.66, 14); void dr; }
  // apron markings: yellow lead-in lines and stand numbers
  for (let k = 0; k < 8; k++) { const x = -80 + k * 18; const l = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 26), new THREE.MeshBasicMaterial({ color: "#f2c230" })); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.06, -46); G.add(l); }
  const birdG = new THREE.BufferGeometry(); birdG.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -1, 0.35, -0.5, -0.2, 0, 0.1, 0, 0, 0, 1, 0.35, -0.5, 0.2, 0, 0.1], 3)); birdG.computeVertexNormals();
  const birds = new THREE.InstancedMesh(birdG, new THREE.MeshBasicMaterial({ color: "#2a2a34", side: THREE.DoubleSide }), 60); const BD: number[][] = []; const br = rng(91);
  for (const [fx, fy, fz] of [[-60, 55, 140], [40, 70, -160], [260, 60, 600], [-200, 80, 380]]) for (let i = 0; i < 15; i++) BD.push([fx + (br() - 0.5) * 40, fy + (br() - 0.5) * 12, fz + (br() - 0.5) * 30, br() * 6, 0.8 + br() * 0.5]);
  G.add(birds);
  const flap = (t: number) => { const Mb = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
    BD.forEach((b, i) => { const k = Math.sin(t * 9 * b[4] + b[3]); P.set(b[0] + t * 7, b[1] + 1.5 * Math.sin(t * 0.7 + b[3]), b[2] + 2 * Math.sin(t * 0.4 + i)); Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
      birds.setMatrixAt(i, Mb.compose(P, Q, S.set(1.1, 0.25 + 1.2 * k, 1.1))); }); birds.instanceMatrix.needsUpdate = true; };
  flap(0);
  // everything that moves on its own: wind in the plants, the windsock, the station flag, the follow-me car on its rounds
  const animate = (t: number) => {
    WIND.value = t; rt.wave(t);
    sock.rotation.y = 0.22 * Math.sin(t * 0.8) + 0.07 * Math.sin(t * 2.9);
    socks.forEach((c, k) => { c.rotation.x = 0.05 * k * Math.sin(t * 8 + k * 0.9); c.position.y = 5.7 - k * 0.17 - 0.04 * k * (0.5 + 0.5 * Math.sin(t * 1.7)); });
    fm.position.x = -20.75 + 3.5 * t; if (fm.position.x > 95) fm.position.x -= 200;
  };
  animate(0);
  return { G, dish: rt.dish, clouds, rotors, flap, animate };
}

// ------------------------------------------------------------------ jets
/** wet paint goo on a canvas: one wobbly body with spiky lobes, spray drops thrown outward (stretched along their flight),
 *  drips running down (dir +1 = canvas down, -1 = up, 0 = both ways) ending in fat drops; a dark rim round the whole
 *  union, a darker belly and a glossy highlight so it reads as thick wet paint, not a flat disc */
export function goo(g: CanvasRenderingContext2D, cx: number, cy: number, R: number, seed: number, dir = 1, drips = 6) {
  const r = rng(seed), P = new Path2D();
  const N = 44, rr: number[] = []; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; rr.push(R * (0.78 + 0.16 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 7 + seed * 2)) * (r() < 0.2 ? 1.22 + r() * 0.42 : 0.92 + r() * 0.12)); }
  const pt = (i: number): [number, number] => { const a = (i / N) * Math.PI * 2, q = rr[(i + N) % N]; return [cx + Math.cos(a) * q * 1.18, cy + Math.sin(a) * q * 0.9]; };
  { const [x0, y0] = pt(0), [x1, y1] = pt(1); P.moveTo((x0 + x1) / 2, (y0 + y1) / 2);
    for (let i = 1; i <= N; i++) { const [x, y] = pt(i), [xn, yn] = pt(i + 1); P.quadraticCurveTo(x, y, (x + xn) / 2, (y + yn) / 2); } P.closePath(); }
  for (let i = 0; i < 22; i++) { const a = r() * Math.PI * 2, d = R * (1.25 + r() * 0.85), s = R * (0.035 + r() * 0.09), x = cx + Math.cos(a) * d * 1.18, y = cy + Math.sin(a) * d * 0.9;
    P.moveTo(x + Math.cos(a) * s * 2.2, y + Math.sin(a) * s * 2.2); P.ellipse(x, y, s * 2.2, s, a, 0, Math.PI * 2); }
  const dl: [number, number, number, number][] = [];
  for (let i = 0; i < drips; i++) { const sd = dir === 0 ? (i % 2 ? 1 : -1) : dir, x = cx + (r() - 0.5) * R * 1.7, w = R * (0.07 + r() * 0.08), L = R * (0.45 + r() * 1.25);
    const y0 = cy + sd * R * 0.45, y1 = y0 + sd * L; dl.push([x, y1, w, sd]);
    P.moveTo(x - w, y0); P.lineTo(x - w * 0.8, y1); P.arc(x, y1, w * 1.35, Math.PI, 0, sd > 0); P.lineTo(x + w, y0); P.closePath(); }
  g.save(); g.lineJoin = "round"; g.strokeStyle = "#7a0c45"; g.lineWidth = Math.max(3, R * 0.07); g.stroke(P);
  const gr = g.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R * 1.8); gr.addColorStop(0, "#ff7ac0"); gr.addColorStop(0.45, "#ff3d9e"); gr.addColorStop(1, "#d81f80");
  g.fillStyle = gr; g.fill(P);
  g.fillStyle = "rgba(255,225,240,0.85)"; g.beginPath(); g.ellipse(cx - R * 0.38, cy - R * 0.3, R * 0.3, R * 0.11, -0.5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(cx - R * 0.02, cy - R * 0.5, R * 0.06, 0, 7); g.fill();
  for (const [x, y, w] of dl) { g.beginPath(); g.arc(x - w * 0.4, y - w * 0.3, w * 0.35, 0, 7); g.fill(); }
  g.restore();
}
const nameTex = (pink: number) => canvasTex(512, 128, (g) => {
  g.fillStyle = "#1d2a52"; g.beginPath(); g.roundRect(6, 14, 500, 100, 30); g.fill();
  g.font = "bold 70px DejaVu Sans, Arial";
  g.font = "bold 70px DejaVu Sans, Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 8; g.strokeStyle = "#2a1a08"; g.strokeText("★ GENERAL ★", 256, 66);
  g.fillStyle = pink ? "#ff4fa8" : "#ffd447"; g.fillText("★ GENERAL ★", 256, 66);
  if (pink) { goo(g, 300, 52, 30, 5, 1, 4); goo(g, 120, 40, 17, 9, 1, 3); goo(g, 430, 70, 13, 13, 1, 2); }
});
/** the dipper's name band: red, rounded, bold white letters with a navy edge and a little up-down wave either side */
const dipperTex = () => once("dipperTex", () => canvasTex(512, 128, (g) => {
  g.translate(256, 64); g.rotate(-0.035); g.translate(-256, -64);
  g.fillStyle = "rgba(0,0,0,0.18)"; g.beginPath(); g.roundRect(10, 16, 494, 102, 32); g.fill();
  g.fillStyle = "#fbfbf6"; g.beginPath(); g.moveTo(40, 10); g.lineTo(468, 10); g.quadraticCurveTo(500, 10, 500, 42); g.lineTo(500, 82); g.quadraticCurveTo(500, 114, 468, 114); g.lineTo(40, 114); g.quadraticCurveTo(8, 114, 8, 82); g.lineTo(8, 42); g.quadraticCurveTo(8, 10, 40, 10); g.fill();
  g.fillStyle = "#d23a2e"; g.beginPath(); g.moveTo(44, 20); g.lineTo(466, 20); g.quadraticCurveTo(490, 20, 490, 44); g.lineTo(490, 80); g.quadraticCurveTo(490, 104, 466, 104); g.lineTo(44, 104); g.quadraticCurveTo(18, 104, 18, 80); g.lineTo(18, 44); g.quadraticCurveTo(18, 20, 44, 20); g.fill();

  g.font = "bold 82px DejaVu Sans, Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 10; g.strokeStyle = "#1d2a52"; g.strokeText("DIPPER", 256, 68); g.fillStyle = "#ffffff"; g.fillText("DIPPER", 256, 68);
  g.lineWidth = 7; g.strokeStyle = "#ffd447"; g.lineCap = "round";
  for (const x0 of [30, 430]) { g.beginPath(); for (let i = 0; i <= 20; i++) { const x = x0 + i * 2.6, y = 64 + Math.sin(i / 20 * Math.PI * 2) * 16; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
}));
const roundel = () => once("roundel", () => canvasTex(128, 128, (g) => { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = "#24427a"; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 16 : 38; g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } g.fill(); }));
const PROF = [[0.02, 7], [0.3, 6.4], [0.55, 5.3], [0.76, 3.6], [0.85, 1.6], [0.86, -2.5], [0.8, -5.2], [0.66, -7]];
/** fuselage radius at x (nose +7, tail -7) */
export const rad = (x: number) => { for (let i = 0; i < PROF.length - 1; i++) { const [r0, y0] = PROF[i], [r1, y1] = PROF[i + 1]; if (x <= y0 && x >= y1) return r0 + ((r1 - r0) * (y0 - x)) / (y0 - y1); } return 0.5; };
/** a decal wrapped on the fuselage: centred at x, `len` long, around the angle `ang` (0 = +z side, pi/2 = top) spanning `span` rad.
 *  The canvas is drawn landscape (text reads nose-ward on the +z side) and turned to run along the body. */
export function decal(G: THREE.Object3D, draw: (g: CanvasRenderingContext2D) => void, x: number, len: number, angIn: number, span: number, w = 512, h = 128) {
  const ang = -angIn;   // callers give the angle from +z towards the TOP; the turned cylinder counts towards the belly
  const c = document.createElement("canvas"); c.width = h; c.height = w; const g = c.getContext("2d")!;
  // on the far side (ang past the top) the canvas is turned half round, so the writing reads upright from that side too
  const far = Math.cos(angIn) < 0; g.translate(0, w); g.rotate(-Math.PI / 2); if (far) { g.translate(w, h); g.rotate(Math.PI); } draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const geo = new THREE.CylinderGeometry(1, 1, len, 24, 24, true, ang - span / 2, span);
  { const P = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const yy = P.getY(i), rr = rad(x + yy) + 0.018, l = Math.hypot(P.getX(i), P.getZ(i)); P.setXYZ(i, (P.getX(i) / l) * rr, yy, (P.getZ(i) / l) * rr); } geo.computeVertexNormals(); }
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.z = -Math.PI / 2; m.position.x = x; m.userData.far = far; (m.material as THREE.Material).userData.far = far; G.add(m); return m;
}
/** a patch of the fuselage skin (centre x, `len` long, round the angle `ang` from +z towards the top, `span` wide) carrying a goo
 *  splat. v runs round the body with the canvas top at the higher side, so the drips run DOWN the skin (dn 0 = a patch over the
 *  top: drips run down both sides). uK (0..1) reveals it outward from the hit with a wobbly front. */
function splatSkin(G: THREE.Object3D, x: number, len: number, ang: number, span: number, seed: number, dn: number) {
  const W = 1024, Hh = 640, a0 = ang - span / 2, a1 = ang + span / 2;
  const t = canvasTex(W, Hh, (g) => { goo(g, W * 0.5, Hh * 0.5, Hh * 0.3, seed, 0, 0);
    const r = rng(seed + 7); for (let i = 0; i < 6; i++) { const sd = dn === 0 ? (i % 2 ? 1 : -1) : 1; goo(g, W * (0.3 + r() * 0.4), Hh * 0.5 + sd * Hh * (0.12 + r() * 0.08), Hh * (0.07 + r() * 0.06), seed * 10 + i, sd, 2); } });
  t.anisotropy = 8;
  const NX = 40, NA = 40, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NX; i++) { const xx = x - len / 2 + (len * i) / NX, rr = rad(xx) + 0.024;
    for (let j = 0; j <= NA; j++) { const th = a0 + (span * j) / NA; pos.push(xx, rr * Math.sin(th), rr * Math.cos(th));
      // the canvas top is the higher side: on the +z side that is the larger angle, on the -z side the smaller
      const v = dn < 0 ? 1 - j / NA : j / NA; uv.push(i / NX, dn === 0 ? j / NA : v); } }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const u = { value: -1 }, m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.5, roughness: 0.18, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, emissive: new THREE.Color("#5a0028"), emissiveIntensity: 0.25 });
  m.onBeforeCompile = (sh) => { sh.uniforms.uK = u; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uK;").replace("#include <map_fragment>", `#include <map_fragment>
    { vec2 d = (vMapUv - 0.5) * vec2(${(W / Hh).toFixed(3)}, 1.0); float an = atan(d.y, d.x); if (length(d) * (1.0 + 0.12 * sin(an * 7.0 + 1.3) + 0.07 * sin(an * 13.0)) > uK * 0.95) discard; }`); };
  const mm = new THREE.Mesh(geo, m); mm.userData.u = u; mm.visible = false; mm.castShadow = false; mm.receiveShadow = true; G.add(mm); return mm;
}
export type Jet = THREE.Group & { setPink: (k: number) => void; slap: (k: number) => void; canopy: THREE.Object3D; gear: THREE.Group; splat: (k: number) => void; burn: (k: number) => void };
/** the jet's skin: base colour, a lighter belly (counter-shading), panel lines with rivets, a little soot towards the tail.
 *  Mapped on the lathe: u runs round the body (u 0..0.5 = the belly), v from tail (0) to nose (1). */
function skinTex(base: string, belly: string, line: string, seed: number) {
  const t = canvasTex(1024, 512, (g) => {
    const W = 1024, Hh = 512; // x = v (along the body), y = u (round it)
    const gr = g.createLinearGradient(0, 0, 0, Hh);
    gr.addColorStop(0, belly); gr.addColorStop(0.42, belly); gr.addColorStop(0.58, base); gr.addColorStop(1, base);
    g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    // soft mottling
    const r = rng(seed); if (seed !== 3) for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "0,0,0"},0.035)`; g.beginPath(); g.ellipse(r() * W, r() * Hh, 6 + r() * 30, 3 + r() * 12, r() * 3, 0, 7); g.fill(); }
    // soot towards the nozzle
    const sg = g.createLinearGradient(0, 0, 140, 0); sg.addColorStop(0, "rgba(20,18,22,0.55)"); sg.addColorStop(1, "rgba(20,18,22,0)"); g.fillStyle = sg; g.fillRect(0, 0, 140, Hh);
    // panel lines across and along the body, with rivet dots
    g.strokeStyle = line; g.lineWidth = 2.2;
    const across = [70, 150, 250, 330, 420, 500, 590, 660, 740, 820, 880];
    for (const x of across) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hh); g.stroke(); }
    for (const y of [64, 128, 192, 256, 320, 384, 448]) for (let k = 0; k < across.length - 1; k++) if ((k + y / 64) % 2 < 1.3) { g.beginPath(); g.moveTo(across[k], y); g.lineTo(across[k + 1], y); g.stroke(); }
    g.fillStyle = line; for (const x of across) for (let y = 6; y < Hh; y += 14) { g.beginPath(); g.arc(x + 5, y, 1.3, 0, 7); g.fill(); }
    // access hatches
    for (let i = 0; i < 9; i++) { const x = 160 + r() * 680, y = 270 + r() * 200; g.strokeRect(x, y, 26 + r() * 30, 16 + r() * 16); }
  });
  t.anisotropy = 8; return t;
}
const wingTex = (base: string, line: string) => { const t = canvasTex(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, "rgba(255,255,255,0.10)"); gr.addColorStop(1, "rgba(0,0,0,0.08)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.45; g.strokeStyle = line; g.lineWidth = 1.4; for (const x of [0, 128]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.stroke();
  g.fillStyle = line; for (const x of [0, 128]) for (let y = 6; y < 256; y += 16) { g.beginPath(); g.arc(x + 4, y, 0.9, 0, 7); g.fill(); } g.strokeRect(60, 150, 36, 22); g.globalAlpha = 1; });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.16, 0.16); return t; };

/** canopy shine: white streaks only (the tint, the darker foot and the outline are done in the glass shader).
 *  x = across the bubble (0 = left foot, 0.5 = the crest, 1 = right foot), y = along it (top = the windscreen tip, bottom = the
 *  rear tip). The streaks keep off the middle of the side walls, where the pilot's face shows through. */
const canopyTex = () => once("canopyTex", () => canvasTex(512, 512, (g) => {
  const W = 512, Hh = 512, P = (u: number, v: number): [number, number] => [u * W, (1 - v) * Hh];
  const streak = (pts: [number, number][], w: number, a: number) => { g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w;
    g.beginPath(); pts.forEach(([u, v], i) => { const [x, y] = P(u, v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.restore(); };
  for (const s of [1, -1]) { const m = (u: number) => 0.5 + s * (u - 0.5);
    // the windscreen (in front of the arch): a fat slanted streak and a thin one beside it
    streak([[m(0.52), 0.975], [m(0.65), 0.93], [m(0.8), 0.895]], 18, 0.9); streak([[m(0.54), 0.932], [m(0.66), 0.897], [m(0.79), 0.868]], 7, 0.85);
    // a thin gleam along the crest, above the head
    streak([[m(0.548), 0.33], [m(0.553), 0.55], [m(0.548), 0.76]], 5, 0.75);
    // behind the head: the same pair again
    streak([[m(0.52), 0.31], [m(0.66), 0.255], [m(0.82), 0.21]], 18, 0.85); streak([[m(0.54), 0.255], [m(0.67), 0.212], [m(0.8), 0.18]], 7, 0.8); }
}));
/** the bubble canopy (F-16 style). Every cross-section x is an ellipse (centre 0.8 r up, half-width w, top D g above the skin) and
 *  the glass is the part of it above the skin, so its foot lies exactly on the fuselage: low and pointed at the windscreen (F),
 *  highest over the pilot's head (P), tapering down into the spine (R), never wider than the body. */
/** the name band's angle round the body: up between the wing root and the canopy foot */
const NAME_A = 0.52;
const CAN = { F: 4.78, P: 3.05, R: 1.22, D: 0.97, W: 0.58 };
const canSec = (x: number) => { const u = x >= CAN.P ? (x - CAN.P) / (CAN.F - CAN.P) : (CAN.P - x) / (CAN.P - CAN.R), g = Math.max(0, 1 - u * u), r = rad(x), yc = 0.8 * r;
  return { yc, h: r + CAN.D * g - yc, w: CAN.W * Math.sqrt(g) }; };
/** the point of section x at angle a from the crest (a > 0 towards +z), `off` m out along the section's normal */
const canAt = (x: number, a: number, off = 0) => { const s = canSec(x), c = Math.cos(a), sn = Math.sin(a), ny = c / s.h, nz = s.w > 1e-6 ? sn / s.w : 0, l = Math.hypot(ny, nz) || 1;
  return new THREE.Vector3(x, s.yc + s.h * c + (off * ny) / l, s.w * sn + (off * nz) / l); };
/** the angle at which section x meets the skin */
const canFoot = (x: number) => { const s = canSec(x), r2 = rad(x) ** 2; let lo = 0, hi = Math.PI;
  for (let k = 0; k < 32; k++) { const m = (lo + hi) / 2, y = s.yc + s.h * Math.cos(m), z = s.w * Math.sin(m); if (y * y + z * z > r2) lo = m; else hi = m; } return lo; };
/** glass (uv: across, along; aFoot = m along the glass from its foot), the frame round its foot, and the windscreen arch */
const canopyGeo = () => once("canopyGeo", () => {
  const NX = 60, NA = 32, pos: number[] = [], uv: number[] = [], foot: number[] = [], idx: number[] = [], right: THREE.Vector3[] = [], left: THREE.Vector3[] = [];
  for (let i = 0; i <= NX; i++) {
    const x = CAN.R + ((CAN.F - CAN.R) * (1 - Math.cos((Math.PI * i) / NX))) / 2, fa = canFoot(x), row: THREE.Vector3[] = [];
    for (let j = 0; j <= NA; j++) row.push(canAt(x, fa * ((2 * j) / NA - 1)));
    const cum = [0]; for (let j = 1; j <= NA; j++) cum.push(cum[j - 1] + row[j].distanceTo(row[j - 1]));
    row.forEach((p, j) => { pos.push(p.x, p.y, p.z); uv.push(j / NA, (x - CAN.R) / (CAN.F - CAN.R)); foot.push(Math.min(cum[j], cum[NA] - cum[j])); });
    // the frame runs along the foot on both sides, lifted a hair off the skin
    const k = (rad(x) + 0.012) / rad(x); right.push(new THREE.Vector3(x, row[NA].y * k, row[NA].z * k)); if (i > 0 && i < NX) left.push(new THREE.Vector3(x, row[0].y * k, row[0].z * k));
  }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const glass = new THREE.BufferGeometry(); glass.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); glass.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  glass.setAttribute("aFoot", new THREE.Float32BufferAttribute(foot, 1)); glass.setIndex(idx); glass.computeVertexNormals();
  const n = glass.attributes.normal as THREE.BufferAttribute;   // the two tips are single points: they take the next row's normals
  for (const [t, s] of [[0, 1], [NX, NX - 1]]) for (let j = 0; j <= NA; j++) { const q = s * (NA + 1) + j; n.setXYZ(t * (NA + 1) + j, n.getX(q), n.getY(q), n.getZ(q)); }
  const XW = 2.15, fw = canFoot(XW), arch: THREE.Vector3[] = []; for (let j = 0; j <= 24; j++) arch.push(canAt(XW, fw * ((2 * j) / 24 - 1), 0.012));
  return { glass, frame: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...right, ...left.reverse()], true, "centripetal"), 240, 0.028, 8, true),
    arch: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arch, false, "centripetal"), 48, 0.024, 8, false) };
});
/** the glass shader: a light blue tint that stays thin where we look straight through (the pilot's face), paler and denser towards
 *  the outline, a darker foot, the white streaks of canopyTex (a little self-lit), and a faint dark line round the silhouette */
const canopyMat = () => { const m = new THREE.MeshStandardMaterial({ map: canopyTex(), roughness: 0.08, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 0.3 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aFoot;\nvarying float vFoot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFoot = aFoot;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vFoot;").replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
    { float shine = diffuseColor.a, nv = abs(dot(normal, normalize(vViewPosition)));   // 1 looking straight through .. 0 at the outline
      float away = max(smoothstep(0.8, 0.9, vMapUv.y), 1.0 - smoothstep(0.24, 0.34, vMapUv.y));   // the windscreen and the rear, clear of the face
      float f = max(1.0 - smoothstep(0.3, 0.95, nv), away * 0.45); vec3 c = mix(vec3(0.50, 0.66, 0.80), vec3(0.12, 0.30, 0.56), f); float a = mix(0.2, 0.78, f);
      float lo = 1.0 - smoothstep(0.0, 0.18, vFoot); c = mix(c, vec3(0.06, 0.13, 0.24), lo * 0.9); a = mix(a, 0.8, lo);
      c = mix(c, vec3(1.0), shine); a = mix(a, 0.97, shine); totalEmissiveRadiance += vec3(0.4) * shine;
      float e = 1.0 - smoothstep(0.1, 0.3, nv); c = mix(c, vec3(0.05, 0.08, 0.16), e * 0.5); a = mix(a, 0.85, e * 0.5);
      e = 1.0 - smoothstep(1.5, 3.0, nv / max(fwidth(nv), 1e-5)); c = mix(c, vec3(0.03, 0.04, 0.08), e * 0.9); a = mix(a, 0.9, e);   // the outline, ~2 px at any distance
      diffuseColor = vec4(c, a); }`);
  };
  return m; };
/** a depth material that draws nothing, so the glass casts no shadow on the jet */
const noShadow = () => once("noShadow", () => new THREE.ShaderMaterial({ vertexShader: "void main(){ gl_Position = vec4(0.0, 0.0, 2.0, 1.0); }", fragmentShader: "void main(){ discard; }" }));
/** depth only (no colour) where the glass shows its outline or a streak, drawn after the pilot: the depth of field then keeps
 *  those sharp with the jet instead of blurring them with the far background seen through the glass */
const canopyMask = () => once("canopyMask", () => new THREE.ShaderMaterial({ colorWrite: false, uniforms: { map: { value: canopyTex() } },
  vertexShader: "varying vec3 vN; varying vec3 vV; varying vec2 vU; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vU = uv; gl_Position = projectionMatrix * mv; }",
  fragmentShader: `uniform sampler2D map; varying vec3 vN; varying vec3 vV; varying vec2 vU;
    void main(){ float nv = abs(dot(normalize(vN), normalize(vV))); if (nv > 3.0 * fwidth(nv) && texture2D(map, vU).a < 0.5) discard; gl_FragColor = vec4(0.0); }` }));
export function jet(kind: "gold" | "dipper"): Jet {
  const G = new THREE.Group() as Jet;
  const gold = kind === "gold";
  const skin = gold ? skinTex("#f6c63c", "#f8d466", "rgba(150,96,10,0.55)", 3) : skinTex("#6f819b", "#b9c4d2", "rgba(28,34,48,0.5)", 8);
  const body = gold ? new THREE.MeshStandardMaterial({ map: skin, roughness: 0.16, metalness: 0.85, emissive: new THREE.Color("#6a4200"), emissiveIntensity: 0.3, envMapIntensity: 2.4 })
    : new THREE.MeshStandardMaterial({ map: skin, roughness: 0.55, metalness: 0.2 });
  const wm = gold ? new THREE.MeshStandardMaterial({ map: wingTex("#f8cc44", "rgba(150,96,10,0.55)"), roughness: 0.16, metalness: 0.85, emissive: new THREE.Color("#6a4200"), emissiveIntensity: 0.3, envMapIntensity: 2.4 })
    : new THREE.MeshStandardMaterial({ map: wingTex("#6f819b", "rgba(28,34,48,0.5)"), roughness: 0.55, metalness: 0.2 });
  const dark = flat(gold ? "#8a6414" : "#3e4a5c", 0.5), steel = flat("#9aa2ae", 0.35), black = flat("#1c1c22", 0.5);
  // fuselage: the profile resampled evenly so the skin's v runs straight along the body
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 48; i++) { const x = -7 + (14 * i) / 48; prof.push(new THREE.Vector2(Math.max(0.015, rad(x)), x)); }
  const fus = mesh(new THREE.LatheGeometry(prof, 36), body); fus.rotation.z = -Math.PI / 2; G.add(fus);
  // radome and pitot tube
  if (!gold) { const nose = mesh(new THREE.LatheGeometry(prof.filter((p) => p.y >= 5.6).map((p) => new THREE.Vector2(p.x + 0.008, p.y)), 36), flat("#4a525e", 0.45)); nose.rotation.z = -Math.PI / 2; G.add(nose); }
  const pit = cyl(G, 0.018, 0.03, 1.0, steel, 0, 0, 0, 6); pit.rotation.z = -Math.PI / 2; pit.position.set(7.4, 0, 0);
  // dorsal spine from the canopy to the fin
  const sp = mesh(new THREE.CylinderGeometry(0.32, 0.38, 5.5, 16, 1, false, -Math.PI / 2, Math.PI), body); sp.rotation.z = Math.PI / 2; sp.position.set(-1.55, 0.62, 0); G.add(sp);
  // canopy: a one-piece bubble whose foot sits on the skin, a thin frame round that foot and a bow behind the seat
  const cg = canopyGeo(), can = mesh(cg.glass, canopyMat(), false); can.renderOrder = 5; can.customDepthMaterial = noShadow(); G.add(can); G.canopy = can;
  const mask = mesh(cg.glass, canopyMask(), false); mask.renderOrder = 4; mask.customDepthMaterial = noShadow(); G.add(mask);
  G.add(mesh(cg.frame, dark), mesh(cg.arch, dark));
  // wings (leading-edge strakes, a sawtooth), tailplanes, fin with a rudder line, wingtip rails
  const wingShape = (pts: number[][]) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) sh.lineTo(q[0], q[1]); return sh; };
  const wing = (pts: number[][], th: number, m: THREE.Material, y: number) => { for (const sgn of [1, -1]) {
    const g = new THREE.ExtrudeGeometry(wingShape(pts.map(([a, b]) => [a, b * sgn])), { depth: th, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
    g.rotateX(Math.PI / 2); g.translate(0, y + th / 2, 0); G.add(mesh(g, m)); } };
  wing([[1.7, 0.62], [-2.8, 0.72], [-4.5, 5.6], [-3.4, 5.7], [-2.6, 5.7]], 0.1, wm, -0.12);
  wing([[-4.9, 0.5], [-6.9, 0.5], [-7.4, 2.7], [-6.5, 2.75]], 0.1, wm, 0.02);
  const fin = new THREE.ExtrudeGeometry(wingShape([[-3.9, 0.55], [-6.9, 0.55], [-7.6, 3.6], [-6.5, 3.65]]), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); fin.translate(0, 0, -0.06); G.add(mesh(fin, wm));
  const rud = box(G, 0.04, 2.6, 0.14, dark, -7.0, 1.0, 0); rud.rotation.z = -0.2;
  // wingtip: a slim practice missile on a pylon under the tip (body, ogive nose, four fins), a nav lens on the tip itself
  for (const sgn of [1, -1]) { const wt = flat("#f2f2f2", 0.4);
    const aam = mesh(new THREE.LatheGeometry([[0.001, -1.3], [0.085, -1.28], [0.09, 0.9], [0.07, 1.12], [0.035, 1.26], [0.001, 1.32]].map(([r, y]) => new THREE.Vector2(r, y)), 16), wt);
    aam.rotation.z = -Math.PI / 2; aam.position.set(-3.3, -0.33, sgn * 5.5); G.add(aam);
    box(G, 1.4, 0.16, 0.05, steel, -3.3, -0.2, sgn * 5.5, 0.02);
    const band = mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.12, 16, 1, true), flat(gold ? "#1d2a52" : "#d23a2e", 0.4)); band.rotation.z = Math.PI / 2; band.position.set(-2.4, -0.33, sgn * 5.5); G.add(band);
    for (const a of [0.785, 2.356, 3.927, 5.498]) { const fn = box(G, 0.3, 0.012, 0.16, wt, -4.45, -0.33 + Math.sin(a) * 0.13, sgn * 5.5 + Math.cos(a) * 0.13, 0.005); fn.rotation.x = -a; }
    const nav = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8, 0, Math.PI), new THREE.MeshBasicMaterial({ color: sgn > 0 ? "#3aff6a" : "#ff3a3a" })); nav.position.set(-3.0, -0.05, sgn * 5.66); nav.rotation.y = sgn > 0 ? 0 : Math.PI; G.add(nav); }
  // nozzle with petals, and the afterburner glow (scaled in flight by jet.burn)
  const noz = mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.9, 20, 1, true), flat("#3a3a42", 0.3)); noz.rotation.z = Math.PI / 2; noz.position.x = -7.25; G.add(noz);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.6, 20), new THREE.MeshBasicMaterial({ color: "#ff9a3a" })); inner.rotation.y = -Math.PI / 2; inner.position.x = -7.1; G.add(inner);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.2, 20, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 vU; void main(){ float a = pow(1.0 - vU.y, 0.0) * pow(vU.y, 1.6); vec3 c = mix(vec3(1.0, 0.45, 0.1), vec3(0.5, 0.75, 1.0), vU.y * vU.y); gl_FragColor = vec4(c * a * 0.9, 1.0); }" }));
  flame.rotation.z = Math.PI / 2; flame.position.x = -7.7 - 1.6; G.add(flame); G.burn = (k: number) => { flame.visible = k > 0.01; flame.scale.set(1, k, 1); flame.position.x = -7.7 - 1.6 * k; };
  if (kind === "gold") {
    const ring = mesh(new THREE.CylinderGeometry(rad(5.93) + 0.012, rad(5.68) + 0.012, 0.25, 36, 1, true), flat("#1d2a52", 0.5)); ring.rotation.z = -Math.PI / 2; ring.position.x = 5.8; G.add(ring);
    const mats: THREE.MeshStandardMaterial[] = [];
    const tex = [nameTex(0), nameTex(1)];
    for (const a of [NAME_A, Math.PI - NAME_A]) { const d = decal(G, (g) => g.drawImage(tex[0].image as HTMLCanvasElement, 0, 0), 4.45, 2.15, a, 0.74); mats.push(d.material as THREE.MeshStandardMaterial); }
    G.setPink = (k) => { for (const m of mats) { const g = ((m.map as THREE.CanvasTexture).image as HTMLCanvasElement).getContext("2d")!; const want = k > 0.5 ? 1 : 0;
      if (m.userData.pink !== want) { m.userData.pink = want; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 128, 512); g.translate(0, 512); g.rotate(-Math.PI / 2); if (m.userData.far) { g.translate(512, 128); g.rotate(Math.PI); } g.drawImage(tex[want].image as HTMLCanvasElement, 0, 0); g.restore(); m.map!.needsUpdate = true; } } };
    G.slap = () => {};
  } else {
    G.setPink = () => {};
    // the name, big: a red band with white letters on both sides, and again on top of each wing for the high shots
    const stk = [NAME_A, Math.PI - NAME_A].map((a) => decal(G, (g) => g.drawImage(dipperTex().image as HTMLCanvasElement, 0, 0), 4.4, 2.3, a, 0.78));
    G.slap = (k) => { for (const m of stk) { m.visible = k >= 0; const s = k < 0.1 ? 1.22 - 0.27 * (k / 0.1) : k < 0.2 ? 0.95 + 0.05 * ((k - 0.1) / 0.1) : 1; m.scale.setScalar(s); } };
    for (const a of [0, Math.PI]) decal(G, (g) => g.drawImage(roundel().image as HTMLCanvasElement, 0, 0), -3.6, 1.1, a, 1.3, 128, 128);
    const stripe = mesh(new THREE.CylinderGeometry(rad(-5.35) + 0.012, rad(-5.85) + 0.012, 0.5, 36, 1, true), flat("#d23a2e", 0.5)); stripe.rotation.z = -Math.PI / 2; stripe.position.x = -5.6; G.add(stripe);
  }
  // landing gear (parked jets): nose wheel and two main wheels, fuselage bottom ~1.25 m up
  const gear = new THREE.Group(); G.add(gear); G.gear = gear; gear.visible = false;
  const tyre = flat("#26262c", 0.6), strut = flat("#c8ccd4", 0.4);
  const chrome = flat("#e8ecf2", 0.15), hubM = flat("#b8bec8", 0.35);
  for (const [x, z, s] of [[4.2, 0, 0.8], [-1.6, 1.3, 1], [-1.6, -1.3, 1]]) {
    const top = z === 0 ? -0.6 : -0.16, bot = -1.25;   // the strut reaches up into the belly or the wing, never hangs in air
    cyl(gear, 0.085, 0.085, top - bot, strut, x, (top + bot) / 2, z, 10); cyl(gear, 0.055, 0.055, 0.55, chrome, x, -1.45, z, 10);
    const lk = box(gear, 0.05, 0.42, 0.05, strut, x + 0.12, -1.3, z, 0.01); lk.rotation.z = 0.35;
    box(gear, 0.6, 0.05, 0.05, strut, x - 0.2, -0.95, z, 0.01).rotation.z = 0.7;
    const r = 0.36 * s, tyreG = new THREE.LatheGeometry([[r * 0.55, -0.13], [r * 0.85, -0.135], [r * 0.98, -0.1], [r, 0], [r * 0.98, 0.1], [r * 0.85, 0.135], [r * 0.55, 0.13]].map(([a, b]) => new THREE.Vector2(a, b * s)), 24);
    for (const sd of z === 0 ? [0.15, -0.15] : [0]) { const w = mesh(tyreG, tyre); w.rotation.x = Math.PI / 2; w.position.set(x, -1.98 + r, z + sd); gear.add(w);
      const hb = mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.24 * s, 16), hubM); hb.rotation.x = Math.PI / 2; hb.position.set(x, -1.98 + r, z + sd); gear.add(hb); }
    if (z === 0) box(gear, 0.06, 0.06, 0.34, strut, x, -1.98 + r, 0, 0.01);
  }
  // paint hits: wet goo splats wrapped on the skin (nose top, both cheeks, wing root); k = (t - hit) / 0.35 spreads them
  const gooP = [splatSkin(G, 5.4, 2.6, Math.PI / 2, Math.PI - 0.4, 3, 0), splatSkin(G, 3.0, 2.3, 0.4, 1.0, 4, 1), splatSkin(G, 3.2, 2.1, Math.PI - 0.4, 1.0, 6, -1)];
  G.splat = (k) => { const K = k <= 0 ? -1 : k < 1 ? 0.6 * (1 - (1 - k) * (1 - k)) : 0.6 + 0.4 * Math.min(1, (k - 1) / 2.6); for (const m of gooP) { m.visible = K > 0; (m.userData.u as { value: number }).value = K; } };
  G.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return G;
}

/** the practice missile: white body, red nose, four fins */
export function missile() {
  const G = new THREE.Group();
  const b = cyl(G, 0.16, 0.16, 2.0, flat("#f4f4f4", 0.4), 0, -1, 0, 12); b.position.set(0, 0, 0); b.rotation.z = Math.PI / 2;
  const n = mesh(new THREE.ConeGeometry(0.16, 0.6, 12), flat("#ff3d9e", 0.4)); n.rotation.z = -Math.PI / 2; n.position.x = 1.3; G.add(n);
  for (let k = 0; k < 4; k++) { const f = box(G, 0.5, 0.02, 0.36, flat("#d23a2e", 0.5), -0.8, -0.01, 0); f.rotation.x = (k * Math.PI) / 2; }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffd27a" })); glow.position.x = -1.05; G.add(glow);
  return G;
}
/** smoke puffs along a path (instanced balls, older ones bigger and fainter) */
export function smokeTrail(p: THREE.Object3D, n = 60) {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, opacity: 0.85, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.3 });
  const balls: THREE.Mesh[] = []; for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), m.clone()); b.visible = false; p.add(b); balls.push(b); }
  return (pts: THREE.Vector3[]) => balls.forEach((b, i) => { const q = pts[i]; b.visible = !!q; if (q) { const age = i / n; b.position.copy(q); b.scale.setScalar(0.35 + age * 1.6); (b.material as THREE.MeshStandardMaterial).opacity = 0.85 * (1 - age); } });
}
/** a pink paint splash: blobs thrown out from a point, k = 0..1 */
/** flying paint: drawn goo drops (irregular, with a rim, a highlight and a little tail), never round balls */
const dropTex = (i: number) => once("drop" + i, () => canvasTex(256, 256, (g) => goo(g, 128, 120, 40, 31 + i * 7, 1, 1)));
export function splash(p: THREE.Object3D, seed = 1) {
  const r = rng(seed), mats = [0, 1, 2, 3, 4, 5].map((i) => new THREE.SpriteMaterial({ map: dropTex(i % 4), transparent: true, depthWrite: false, rotation: i * 1.05 }));
  const bits = Array.from({ length: 48 }, (_, i) => { const b = new THREE.Sprite(mats[i % mats.length]); b.visible = false; p.add(b);
    const v = new THREE.Vector3(r() - 0.5, r() - 0.3, r() - 0.5).normalize().multiplyScalar(2.5 + r() * 6.5); return { b, v, s: 0.22 + r() * 0.7 }; });
  return (at: THREE.Vector3, k: number, drift: THREE.Vector3) => { const o = Math.max(0, 1 - Math.max(0, k - 0.55) / 0.45); for (const m of mats) m.opacity = o;
    for (const q of bits) { q.b.visible = k > 0 && k < 1; q.b.position.copy(at).addScaledVector(q.v, Math.pow(k, 0.6)).addScaledVector(drift, k); const sc = q.s * (1 - 0.45 * k); q.b.scale.set(sc, sc, 1); } };
}

// ------------------------------------------------------------------ interiors
/** a sunny view for a window: blue sky, puffy clouds, golden fields and a green hill line */
const viewTex = () => once("view", () => canvasTex(256, 192, (g) => {
  const sk = g.createLinearGradient(0, 0, 0, 120); sk.addColorStop(0, "#2a7ee6"); sk.addColorStop(1, "#cfe8fb"); g.fillStyle = sk; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#ffffff"; for (const [x, y, r] of [[50, 50, 18], [72, 42, 22], [96, 52, 16], [180, 70, 14], [198, 62, 19], [218, 72, 13]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = "#5aa634"; g.beginPath(); g.moveTo(0, 122); for (let x = 0; x <= 256; x += 16) g.lineTo(x, 116 + 8 * Math.sin(x / 30)); g.lineTo(256, 192); g.lineTo(0, 192); g.fill();
  g.fillStyle = "#f2c040"; g.fillRect(0, 138, 256, 54); g.fillStyle = "#e0a828"; for (let y = 142; y < 192; y += 7) g.fillRect(0, y, 256, 2);
  g.fillStyle = "#e98a7a"; g.fillRect(150, 104, 14, 16); g.fillStyle = "#d6433a"; g.beginPath(); g.moveTo(148, 104); g.lineTo(157, 96); g.lineTo(166, 104); g.fill();
}));
/** a big picture of the world set well behind a window opening, so the view moves a little with the camera */
function outside(G: THREE.Object3D, view: THREE.Texture | undefined, x: number, y: number, z: number, w: number, h: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: view ?? viewTex(), toneMapped: false, fog: false }));
  m.position.set(x, y, z); m.userData.noShadow = true; G.add(m); return m;
}
/** a wall along x with a rectangular opening (x0..x1, y0..y1); returns nothing, builds four boxes */
function holedWall(G: THREE.Object3D, mat: (w: number, h: number) => THREE.Material, W: number, Hh: number, D: number, z: number, x0: number, x1: number, y0: number, y1: number) {
  const L = -W / 2, Rr = W / 2;
  box(G, x0 - L, Hh, D, mat(x0 - L, Hh), (L + x0) / 2, 0, z); box(G, Rr - x1, Hh, D, mat(Rr - x1, Hh), (x1 + Rr) / 2, 0, z);
  box(G, x1 - x0, y0, D, mat(x1 - x0, y0), (x0 + x1) / 2, 0, z); box(G, x1 - x0, Hh - y1, D, mat(x1 - x0, Hh - y1), (x0 + x1) / 2, y1, z);
}
const label = (txt: string, w = 256, h = 64, bg = "#e8e2d0", fg = "#222", px = 34) => canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = "#555"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
  g.fillStyle = fg; g.font = `bold ${px}px DejaVu Sans, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 2); });

/** the radar room: cream walls over a teal dado, a sunny window, and a long operator console: a sloped panel crowded
 *  with lit push-buttons, toggle switches, dials, meters and little screens round a round scope with a bearing ring,
 *  two monitors on top, a keyboard, a red telephone, a desk microphone and a mug; tall equipment racks with blinking
 *  lamps and tape reels at both ends. drawScope(t, blips) repaints the scope (and blinks the lamps). */
export function radarRoom(view?: THREE.Texture) {
  const G = new THREE.Group(); const r = rng(29);
  box(G, 12, 0.2, 10, flat("#3a4256", 0.8), 0, -0.2, 0);
  const floor = canvasTex(256, 256, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#8c96a8" : "#aab4c4"; g.fillRect(x * 32, y * 32, 32, 32); } });
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(4, 3);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), new THREE.MeshStandardMaterial({ map: floor, roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; fl.receiveShadow = true; G.add(fl);
  const wall = flat("#efe3c8", 0.85), trim = flat("#3f8a86", 0.7), cream = flat("#f4f0e4", 0.5);
  holedWall(G, () => wall, 12, 4, 0.3, -3.2, 1.95, 3.85, 1.9, 3.2); box(G, 0.3, 4, 10, wall, -5.5, 0, 0); box(G, 0.3, 4, 10, wall, 5.5, 0, 0);
  box(G, 12, 1.3, 0.34, trim, 0, 0, -3.15); box(G, 0.34, 1.3, 10, trim, -5.45, 0, 0); box(G, 0.34, 1.3, 10, trim, 5.45, 0, 0);
  box(G, 12, 0.12, 0.38, cream, 0, 1.3, -3.13);
  outside(G, view, 5.0, 4.0, -11, 24, 18);
  for (const [w2, h2, x2, y2] of [[2.1, 0.12, 2.9, 1.84], [2.1, 0.12, 2.9, 3.14], [0.12, 1.42, 1.9, 1.84], [0.12, 1.42, 3.9, 1.84], [0.08, 1.3, 2.9, 1.9]] as number[][]) box(G, w2, h2, 0.14, cream, x2, y2, -3.0);
  // --- the console desk
  const deskTex = canvasTex(512, 96, (g) => { g.fillStyle = "#7f8a96"; g.fillRect(0, 0, 512, 96); g.fillStyle = "#6c7682"; g.fillRect(0, 0, 512, 10);
    for (const x0 of [16, 190, 364]) { g.fillStyle = "#8c97a3"; g.fillRect(x0, 22, 132, 60); g.strokeStyle = "#4a525c"; g.lineWidth = 3; g.strokeRect(x0, 22, 132, 60); g.fillStyle = "#c8ccd2"; g.fillRect(x0 + 50, 46, 32, 7); }
    g.fillStyle = "#4a525c"; for (let x = 160; x < 186; x += 6) g.fillRect(x, 26, 3, 52); for (let x = 334; x < 360; x += 6) g.fillRect(x, 26, 3, 52); });
  const steel = flat("#7a8598", 0.5);
  box(G, 5.6, 1.0, 1.1, [steel, steel, flat("#8a95a6", 0.45), steel, new THREE.MeshStandardMaterial({ map: deskTex, roughness: 0.55, metalness: 0.2 }), steel], 0, 0, -2.4, 0);
  // the sloped instrument panel: a crowded painted face plus real knobs, levers and a guarded red button
  const pt = canvasTex(1024, 168, (g) => {
    g.fillStyle = "#5f7078"; g.fillRect(0, 0, 1024, 168); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.04})`; g.fillRect(r() * 1024, r() * 168, 6, 1); }
    g.strokeStyle = "#3a464c"; g.lineWidth = 3; for (const x of [6, 300, 412, 612, 724, 1018]) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x, 162); g.stroke(); } g.strokeRect(3, 3, 1018, 162);
    g.fillStyle = "#9aa8ae"; for (const [x, y] of [[12, 10], [12, 156], [1010, 10], [1010, 156], [306, 10], [606, 10], [718, 10]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    const lamps = ["#ff4a3a", "#ffb02e", "#3aff7a", "#f4f4f4", "#3ab0ff"];
    for (let row = 0; row < 4; row++) for (let k = 0; k < 11; k++) { const x = 20 + k * 25, y = 18 + row * 26; g.fillStyle = "#2a3236"; g.fillRect(x - 2, y - 2, 20, 18); g.fillStyle = lamps[(row * 3 + k * 7) % 5]; g.globalAlpha = 0.55 + 0.45 * ((k + row) % 3 === 0 ? 1 : 0.4); g.fillRect(x, y, 16, 14); g.globalAlpha = 1; }
    g.fillStyle = "#e8e2d0"; for (let row = 0; row < 4; row++) g.fillRect(20, 33 + row * 26, 270, 2);
    for (const [cx, txt] of [[340, "PWR"], [378, "STBY"]] as [number, string][]) { g.fillStyle = "#e8e2d0"; g.beginPath(); g.arc(cx, 40, 20, 0, 7); g.fill(); g.strokeStyle = "#222"; g.lineWidth = 2; g.stroke();
      g.strokeStyle = "#c0392b"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, 40); g.lineTo(cx + 12, 28); g.stroke(); g.fillStyle = "#222"; g.font = "bold 11px DejaVu Sans, Arial"; g.textAlign = "center"; g.fillText(txt, cx, 74); }
    g.fillStyle = "#1a2a1e"; g.fillRect(322, 92, 76, 56); g.fillStyle = "#6aff8a"; g.font = "10px DejaVu Sans Mono, monospace"; g.textAlign = "left"; for (let l = 0; l < 5; l++) g.fillText(["SECT 07", "RNG 120", "GAIN 6", "TRK 00", "OK ▮"][l], 326, 104 + l * 10);
    g.fillStyle = "#3a464c"; g.beginPath(); g.arc(512, 84, 82, 0, 7); g.fill();
    g.fillStyle = "#e8e2d0"; g.font = "bold 12px DejaVu Sans, Arial"; g.textAlign = "center"; g.fillText("RANGE", 440, 160); g.fillText("GAIN", 584, 160);
    for (let k = 0; k < 4; k++) { const x = 640 + k * 20; g.fillStyle = "#c8ccd2"; g.fillRect(x, 24, 8, 40); g.fillStyle = "#2a3236"; g.fillRect(x + 1, 30 + ((k * 13) % 20), 6, 10); }
    g.fillStyle = "#1a2a1e"; g.fillRect(736, 16, 130, 70); g.strokeStyle = "#4aff7a"; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 130; x += 4) g.lineTo(736 + x, 52 + 18 * Math.sin(x / 9) * Math.exp(-x / 120)); g.stroke();
    g.strokeStyle = "rgba(74,255,122,0.3)"; g.lineWidth = 1; for (let x = 746; x < 866; x += 20) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x, 84); g.stroke(); }
    for (let row = 0; row < 4; row++) for (let k = 0; k < 3; k++) { g.fillStyle = "#d8d4c8"; g.fillRect(880 + k * 22, 16 + row * 20, 18, 16); g.fillStyle = "#222"; g.font = "bold 11px DejaVu Sans, Arial"; g.textAlign = "center"; g.fillText("123456789*0#"[row * 3 + k], 889 + k * 22, 28 + row * 20); }
    for (let k = 0; k < 6; k++) { g.fillStyle = lamps[k % 5]; g.beginPath(); g.arc(752 + k * 20, 108, 7, 0, 7); g.fill(); g.strokeStyle = "#222"; g.lineWidth = 2; g.stroke(); }
    for (const [x, t2] of [[740, "TX"], [790, "RX"], [840, "IFF"], [890, "ALERT"]] as [number, string][]) { g.fillStyle = "#e8e2d0"; g.fillRect(x, 128, 44, 18); g.fillStyle = "#222"; g.font = "bold 11px DejaVu Sans, Arial"; g.textAlign = "center"; g.fillText(t2, x + 22, 141); }
    for (let k = 0; k < 12; k++) { g.fillStyle = "#c8ccd2"; g.fillRect(24 + k * 22, 128, 10, 22); g.fillStyle = "#2a3236"; g.fillRect(26 + k * 22, k % 3 ? 130 : 138, 6, 10); }
  });
  const pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.5, metalness: 0.25 }), pd = flat("#5b6578", 0.5);
  const top = box(G, 5.6, 0.9, 0.5, [pd, pd, pd, pd, pm, pd], 0, 1.0, -2.75, 0); top.rotation.x = -0.3;
  const knob = (x: number, y: number, rr: number, c: string) => { const k = cyl(top, rr, rr * 1.1, 0.06, flat(c, 0.35), x, 0, 0, 16); k.rotation.x = Math.PI / 2; k.position.set(x, y, 0.28); const t2 = box(top, rr * 0.25, rr * 0.9, 0.02, flat("#f4f4f4", 0.4), 0, 0, 0); t2.position.set(x, y + rr * 0.35, 0.315); };
  knob(-0.56, -0.36, 0.06, "#1e2226"); knob(0.56, -0.36, 0.06, "#1e2226"); knob(-0.6, 0.2, 0.045, "#c0392b"); knob(0.6, 0.2, 0.045, "#2a57a6");
  for (let k = 0; k < 6; k++) { const lv = cyl(top, 0.012, 0.012, 0.09, flat("#d8dce2", 0.3), 0, 0, 0, 6); lv.rotation.x = Math.PI / 2 - 0.5; lv.position.set(-2.6 + k * 0.12, -0.34, 0.3); }
  const guard = mesh(new THREE.TorusGeometry(0.07, 0.015, 8, 20), flat("#f2c230", 0.4)); guard.position.set(2.62, -0.3, 0.27); top.add(guard);
  const big = cyl(top, 0.055, 0.06, 0.05, new THREE.MeshStandardMaterial({ color: "#e8322a", emissive: new THREE.Color("#5a0a06"), roughness: 0.3 }), 0, 0, 0, 18); big.rotation.x = Math.PI / 2; big.position.set(2.62, -0.3, 0.28);
  // the scope with a bearing ring
  const scope = document.createElement("canvas"); scope.width = scope.height = 512; const st = new THREE.CanvasTexture(scope); st.colorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshBasicMaterial({ map: st, toneMapped: false })); sc.position.set(0, 1.5, -2.49); sc.rotation.x = -0.3; G.add(sc);
  const ringT = canvasTex(512, 512, (g) => { g.fillStyle = "#2a2f3a"; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill(); g.fillStyle = "#e8e2d0"; g.font = "bold 22px DejaVu Sans, Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2 - Math.PI / 2; g.strokeStyle = "#e8e2d0"; g.lineWidth = k % 3 ? 2 : 4; g.beginPath(); g.moveTo(256 + Math.cos(a) * 214, 256 + Math.sin(a) * 214); g.lineTo(256 + Math.cos(a) * (k % 3 ? 224 : 232), 256 + Math.sin(a) * (k % 3 ? 224 : 232)); g.stroke();
      if (k % 3 === 0) g.fillText(String(k * 10).padStart(3, "0"), 256 + Math.cos(a) * 243, 256 + Math.sin(a) * 243); } });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.43, 0.52, 64), new THREE.MeshStandardMaterial({ map: ringT, roughness: 0.5 })); ring.position.set(0, 1.5, -2.485); ring.rotation.x = -0.3; G.add(ring);
  const bez = mesh(new THREE.TorusGeometry(0.525, 0.03, 10, 48), flat("#1e2226", 0.3)); bez.position.copy(ring.position); bez.rotation.x = -0.3; G.add(bez);
  // two little monitors on the panel top
  const screens: THREE.CanvasTexture[] = [];
  for (const x of [-1.75, 1.75]) { const cvs = document.createElement("canvas"); cvs.width = 256; cvs.height = 192; const t2 = new THREE.CanvasTexture(cvs); t2.colorSpace = THREE.SRGBColorSpace; screens.push(t2);
    const mon = new THREE.Group(); mon.position.set(x, 1.82, -2.95); mon.rotation.x = -0.12; G.add(mon);
    box(mon, 0.86, 0.62, 0.42, flat("#c8c4b4", 0.6), 0, 0, 0, 0.04); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.48), new THREE.MeshBasicMaterial({ map: t2, toneMapped: false })); scr.position.set(0, 0.31, 0.215); mon.add(scr); }
  // desk things: keyboard, red telephone, microphone, mug, clipboard
  const kb = canvasTex(256, 96, (g) => { g.fillStyle = "#3a3f48"; g.fillRect(0, 0, 256, 96); for (let row = 0; row < 4; row++) for (let k = 0; k < 14; k++) { g.fillStyle = "#d8d4c8"; g.fillRect(6 + k * 18, 8 + row * 21, 14, 16); } g.fillRect(60, 8 + 4 * 21 - 2, 140, 8); });
  box(G, 1.1, 0.04, 0.36, [flat("#3a3f48", 0.6), flat("#3a3f48", 0.6), new THREE.MeshStandardMaterial({ map: kb, roughness: 0.6 }), flat("#3a3f48", 0.6), flat("#3a3f48", 0.6), flat("#3a3f48", 0.6)], -1.2, 1.0, -2.1);
  const phone = new THREE.Group(); phone.position.set(2.05, 1.0, -2.12); phone.rotation.y = -0.3; G.add(phone); const red = flat("#c8322a", 0.35);
  box(phone, 0.3, 0.1, 0.24, red, 0, 0, 0, 0.03); const hs = box(phone, 0.34, 0.06, 0.07, red, 0, 0.12, 0, 0.03); void hs; for (const sx of [-1, 1]) { const ear = cyl(phone, 0.05, 0.05, 0.06, red, sx * 0.15, 0.1, 0, 12); void ear; }
  const dial = cyl(phone, 0.07, 0.07, 0.01, flat("#f4f4f4", 0.4), 0, 0.1, 0.07, 16); dial.rotation.x = 0.6;
  cyl(G, 0.07, 0.09, 0.03, flat("#2a2f3a", 0.5), 0.9, 1.0, -2.2, 12); const neck = cyl(G, 0.008, 0.008, 0.3, flat("#c8ccd2", 0.3), 0.9, 1.03, -2.2, 6); neck.rotation.x = 0.4;
  const mic = mesh(new THREE.SphereGeometry(0.035, 12, 8), flat("#2a2f3a", 0.4)); mic.position.set(0.9, 1.31, -2.08); G.add(mic);
  const mug = cyl(G, 0.05, 0.045, 0.11, flat("#f4f4f4", 0.5), 1.45, 1.0, -2.05, 14); void mug; const coffee = cyl(G, 0.044, 0.044, 0.005, flat("#4a2a16", 0.3), 1.45, 1.1, -2.05, 14); void coffee;
  const cb = box(G, 0.3, 0.015, 0.4, flat("#a8743c", 0.6), -2.25, 1.0, -2.1); cb.rotation.y = 0.2; const paper = box(G, 0.26, 0.004, 0.34, flat("#fbfaf4", 0.8), -2.25, 1.016, -2.08); paper.rotation.y = 0.2;
  // equipment racks with tape reels and blinking lamps
  const blink: THREE.Mesh[] = [];
  for (const x of [-4.95, 4.95]) { const rk = new THREE.Group(); rk.position.set(x, 0, -2.75); G.add(rk);
    const rt = canvasTex(128, 384, (g) => { g.fillStyle = "#b8bcb0"; g.fillRect(0, 0, 128, 384); g.strokeStyle = "#6a6e66"; g.lineWidth = 3; for (let y = 8; y < 384; y += 76) g.strokeRect(6, y, 116, 70);
      for (const cx of [38, 90]) { g.fillStyle = "#2a2a30"; g.beginPath(); g.arc(cx, 46, 22, 0, 7); g.fill(); g.fillStyle = "#8a8e96"; g.beginPath(); g.arc(cx, 46, 7, 0, 7); g.fill(); g.strokeStyle = "#8a8e96"; g.lineWidth = 2; for (let a = 0; a < 6.28; a += 2.09) { g.beginPath(); g.moveTo(cx + Math.cos(a) * 9, 46 + Math.sin(a) * 9); g.lineTo(cx + Math.cos(a) * 19, 46 + Math.sin(a) * 19); g.stroke(); } }
      g.fillStyle = "#4a4e56"; for (let y = 250; y < 300; y += 7) g.fillRect(14, y, 100, 3);
      for (let k = 0; k < 3; k++) { g.fillStyle = "#e8e2d0"; g.beginPath(); g.arc(30 + k * 34, 340, 13, 0, 7); g.fill(); g.strokeStyle = "#c0392b"; g.lineWidth = 2; g.beginPath(); g.moveTo(30 + k * 34, 340); g.lineTo(38 + k * 34, 332); g.stroke(); } });
    box(rk, 0.9, 2.6, 0.6, [flat("#a8aca0", 0.6), flat("#a8aca0", 0.6), flat("#a8aca0", 0.6), flat("#a8aca0", 0.6), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.6 }), flat("#a8aca0", 0.6)], 0, 0, 0, 0.03);
    for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: ["#ff4a3a", "#ffb02e", "#3aff7a"][(k + row) % 3] })); l.position.set(-0.3 + k * 0.12, 1.32 + row * 0.12, 0.31); rk.add(l); blink.push(l); } }
  // a wall map with pins, a clock, a sign
  const map = canvasTex(512, 320, (g) => { g.fillStyle = "#e8dcb8"; g.fillRect(0, 0, 512, 320); g.strokeStyle = "#8a7a52"; g.lineWidth = 3; g.strokeRect(4, 4, 504, 312);
    g.fillStyle = "#9ac46a"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(60 + i * 50, 160 + Math.sin(i) * 60, 40, 28, 0, 0, 7); g.fill(); }
    g.strokeStyle = "#c0392b"; g.setLineDash([12, 8]); g.lineWidth = 4; g.beginPath(); g.moveTo(330, 10); g.lineTo(320, 310); g.stroke(); g.setLineDash([]);
    for (const [x, y, c] of [[120, 120, "#c0392b"], [200, 200, "#2a57a6"], [400, 140, "#c0392b"], [80, 240, "#f2c230"]] as [number, number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } });
  const mp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshStandardMaterial({ map, roughness: 0.8 })); mp.position.set(-2.9, 2.45, -3.03); G.add(mp);
  const clk = canvasTex(128, 128, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = "#222"; g.stroke(); g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.moveTo(64, 64); g.lineTo(92, 70); g.stroke(); });
  const ck = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), new THREE.MeshBasicMaterial({ map: clk })); ck.position.set(4.7, 3.2, -3.03); G.add(ck);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshStandardMaterial({ map: label("KEEP WATCH", 512, 128, "#2f4a7a", "#ffffff", 60), roughness: 0.6 })); sg.position.set(0, 3.45, -3.03); G.add(sg);
  const ceil = box(G, 12, 0.2, 10, flat("#f4efe2", 0.9), 0, 4.0, 0);
  for (const lx of [-2.4, 2.4]) { const sh = mesh(new THREE.CylinderGeometry(0.22, 0.55, 0.35, 20, 1, true), flat("#3f8a86", 0.5)); sh.position.set(lx, 3.45, 0.2); G.add(sh); cyl(G, 0.015, 0.015, 0.4, flat("#2a2f3a", 0.4), lx, 3.62, 0.2, 6);
    const bulb = mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff4d8" })); bulb.position.set(lx, 3.34, 0.2); G.add(bulb); }
  /** draw the scope: sweep, range rings, a faint map of the hills and the border, blips [x, y, strength] in -1..1 */
  const drawScope = (t: number, blips: [number, number, number][]) => {
    const g = scope.getContext("2d")!; g.fillStyle = "#04200f"; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(90,255,140,0.18)"; g.lineWidth = 3; for (let k = 0; k < 5; k++) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, 120 + k * 70 + 14 * Math.sin(x / 40 + k)); g.stroke(); }
    g.strokeStyle = "rgba(255,120,90,0.45)"; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(330, 0); g.lineTo(316, 512); g.stroke(); g.setLineDash([]);
    g.strokeStyle = "rgba(90,255,140,0.35)"; g.lineWidth = 2; for (const rr of [60, 130, 200, 250]) { g.beginPath(); g.arc(256, 256, rr, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 256); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
    g.fillStyle = "rgba(120,255,160,0.6)"; g.font = "16px DejaVu Sans Mono, monospace"; for (const [rr, n] of [[60, "10"], [130, "20"], [200, "30"]] as [number, string][]) g.fillText(n, 260 + rr, 250);
    const a = t * 2.4;
    for (let k = 0; k < 40; k++) { const aa = a - k * 0.02; g.strokeStyle = `rgba(110,255,150,${0.5 * (1 - k / 40)})`; g.lineWidth = 6; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(aa) * 256, 256 + Math.sin(aa) * 256); g.stroke(); }
    for (const [x, y, s2] of blips) { const ang = Math.atan2(y, x); let d = (a - ang) % (Math.PI * 2); if (d < 0) d += Math.PI * 2; const fade = Math.max(0.25, 1 - d / 5);
      g.fillStyle = `rgba(190,255,190,${fade * s2})`; g.beginPath(); g.arc(256 + x * 230, 256 + y * 230, 10 + 14 * s2 * fade, 0, 7); g.fill(); }
    st.needsUpdate = true;
    screens.forEach((t2, i) => { const c2 = t2.image as HTMLCanvasElement, h = c2.getContext("2d")!; h.fillStyle = "#06180c"; h.fillRect(0, 0, 256, 192); h.strokeStyle = "rgba(90,255,140,0.3)"; h.lineWidth = 1;
      for (let x = 0; x < 256; x += 32) { h.beginPath(); h.moveTo(x, 0); h.lineTo(x, 192); h.stroke(); } for (let y = 0; y < 192; y += 32) { h.beginPath(); h.moveTo(0, y); h.lineTo(256, y); h.stroke(); }
      h.fillStyle = "#6aff8a"; h.font = "14px DejaVu Sans Mono, monospace";
      if (i === 0) { for (let l = 0; l < 7; l++) h.fillText(["SECTOR 7", "ALT  LOW", "SPD  ---", "TRK  " + (blips.length ? "001" : "---"), "IFF  " + (blips.length ? "GOLD" : "NONE"), "BRG  " + String(Math.floor(t * 37) % 360).padStart(3, "0"), "STATUS OK"][l], 14, 24 + l * 22); }
      else { h.strokeStyle = "#6aff8a"; h.lineWidth = 2; h.beginPath(); for (let x = 0; x <= 256; x += 4) h.lineTo(x, 110 - 40 * Math.abs(Math.sin(x / 18 + t * 3)) * (blips.length ? 1 : 0.15)); h.stroke(); h.fillText(blips.length ? "CONTACT" : "CLEAR", 14, 24); }
      t2.needsUpdate = true; });
    blink.forEach((l, i) => { l.visible = Math.sin(t * (2 + (i % 5)) + i * 1.7) > -0.3; });
  };
  G.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.receiveShadow = true; m.castShadow = !m.userData.noShadow; } });
  ceil.castShadow = false;
  return { G, drawScope };
}

/** the war-room map: a flat painted map of the border sector (1:260, table x = (wx - MODEL_C.x) / 260): wavy
 *  patchwork fields with hedge lines and the hills shaded in, a river, roads, woods, the border as a red dashed line
 *  with the far side hatched, a grid with letters, a compass and a title cartouche */
const MAP_W = 6.0, MAP_D = 3.2;
const mapTex = () => once("map", () => {
  const W = 2048, Hh = 1092, c = document.createElement("canvas"); c.width = W; c.height = Hh; const g = c.getContext("2d")!;
  const x0 = MODEL_C[0] - (MAP_W / 2) * 260, z0 = MODEL_C[1] - (MAP_D / 2) * 260, X = (wx: number) => ((wx - x0) / (MAP_W * 260)) * W, Y = (wz: number) => ((wz - z0) / (MAP_D * 260)) * Hh;
  const w2 = 1024, h2 = 546, sc = document.createElement("canvas"); sc.width = w2; sc.height = h2; const sg = sc.getContext("2d")!, img = sg.createImageData(w2, h2), D = img.data;
  let prev = new Int32Array(w2);
  for (let j = 0; j < h2; j++) { const z = z0 + (j / h2) * MAP_D * 260; const row = new Int32Array(w2); let pid = -1;
    for (let i = 0; i < w2; i++) { const x = x0 + (i / w2) * MAP_W * 260; const [fx, fz, hh] = fid(x, z); const id = (fx * 7919 + fz * 104729) | 0; row[i] = id;
      const col = FIELD[Math.floor(hh * FIELD.length)]; const sh = 1 + 0.05 * (H(x - 3, z) - H(x + 3, z)) + 0.03 * (H(x, z - 3) - H(x, z + 3));
      let r = col.r * sh, gg = col.g * sh, b = col.b * sh;
      if ((pid !== -1 && pid !== id) || (j > 0 && prev[i] !== id)) { r = 0.2; gg = 0.4; b = 0.13; }
      pid = id; const o = (j * w2 + i) * 4; D[o] = Math.min(255, Math.pow(Math.max(0, r), 1 / 2.2) * 255); D[o + 1] = Math.min(255, Math.pow(Math.max(0, gg), 1 / 2.2) * 255); D[o + 2] = Math.min(255, Math.pow(Math.max(0, b), 1 / 2.2) * 255); D[o + 3] = 255; }
    prev = row; }
  sg.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(sc, 0, 0, W, Hh);
  const rr = rng(57);
  // woods
  for (let k = 0; k < 26; k++) { const cx = rr() * W, cy = rr() * Hh; for (let i = 0; i < 14; i++) { g.fillStyle = ["#2f7a2a", "#3a8a30", "#276a26"][i % 3]; g.beginPath(); g.arc(cx + (rr() - 0.5) * 70, cy + (rr() - 0.5) * 50, 8 + rr() * 10, 0, 7); g.fill(); } }
  // a river and two roads
  const curve = (pts: number[][], w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); g.stroke(); };
  const river = [[-20, 160], [260, 230], [430, 150], [640, 300], [760, 520], [980, 640], [1200, 980], [1300, 1120]];
  curve(river, 26, "#2f6aa8"); curve(river, 18, "#5aaee0");
  const road1 = [[0, 900], [400, 860], [800, 930], [1200, 880], [1600, 940], [2060, 900]], road2 = [[560, -10], [600, 300], [540, 600], [620, 1100]];
  for (const rd of [road1, road2]) { curve(rd, 14, "#8a7a5a"); curve(rd, 9, "#f4ecd8"); }
  // the enemy side, hatched, and the border
  const bx = X(BORDER); g.fillStyle = "rgba(200,60,50,0.08)"; g.fillRect(bx, 0, W - bx, Hh); g.strokeStyle = "rgba(170,40,40,0.16)"; g.lineWidth = 3; for (let k = -Hh; k < W; k += 34) { g.beginPath(); g.moveTo(Math.max(bx, k), Math.max(0, bx - k)); g.lineTo(k + Hh, Hh); g.stroke(); }
  g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.setLineDash([]); g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx, Hh); g.stroke();
  g.strokeStyle = "#d02a24"; g.lineWidth = 9; g.setLineDash([30, 16]); g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx, Hh); g.stroke(); g.setLineDash([]);
  g.save(); g.translate(bx - 18, 300); g.rotate(-Math.PI / 2); g.fillStyle = "#b01e1a"; g.font = "bold 34px DejaVu Sans, Arial"; g.textAlign = "center"; g.fillText("B O R D E R", 0, 0); g.restore();
  // grid with letters and numbers
  g.strokeStyle = "rgba(60,40,20,0.22)"; g.lineWidth = 2; for (let x = 128; x < W; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hh); g.stroke(); } for (let y = 128; y < Hh; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = "rgba(60,40,20,0.7)"; g.font = "bold 22px DejaVu Sans, Arial"; g.textAlign = "center"; for (let k = 0; k < 16; k++) g.fillText("ABCDEFGHIJKLMNOP"[k], 64 + k * 128, 30); for (let k = 0; k < 8; k++) g.fillText(String(k + 1), 22, 74 + k * 128);
  // compass rose and title cartouche
  g.save(); g.translate(150, Hh - 150); g.fillStyle = "rgba(250,244,226,0.85)"; g.beginPath(); g.arc(0, 0, 84, 0, 7); g.fill(); g.strokeStyle = "#5a4630"; g.lineWidth = 4; g.stroke();
  for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.fillStyle = k % 2 ? "#5a4630" : "#c0392b"; g.beginPath(); g.moveTo(0, -74); g.lineTo(14, 0); g.lineTo(-14, 0); g.fill(); } g.restore();
  g.fillStyle = "#5a4630"; g.font = "bold 28px DejaVu Sans, Arial"; g.fillText("N", 150, Hh - 246);
  g.fillStyle = "rgba(250,244,226,0.92)"; g.fillRect(W - 560, Hh - 150, 520, 110); g.strokeStyle = "#5a4630"; g.lineWidth = 6; g.strokeRect(W - 560, Hh - 150, 520, 110); g.lineWidth = 2; g.strokeRect(W - 550, Hh - 140, 500, 90);
  g.fillStyle = "#3a2a1a"; g.font = "bold 40px DejaVu Serif, Georgia, serif"; g.fillText("SECTOR 7 · BORDER HILLS", W - 300, Hh - 84); g.font = "22px DejaVu Serif, Georgia, serif"; g.fillText("scale 1 : 26 000", W - 300, Hh - 54);
  // a paper edge
  g.strokeStyle = "#6a4a2a"; g.lineWidth = 22; g.strokeRect(0, 0, W, Hh); g.strokeStyle = "#e8d8b0"; g.lineWidth = 6; g.strokeRect(18, 18, W - 36, Hh - 36);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });

/** the war room: warm striped walls over wood panels, red curtains round a sunny window, a portrait and a clock, a
 *  big red chair, flags, and a long map table: a flat painted map with tiny 3D villages and trees, the enemy radar
 *  model, two model jets on stands, a ruler, a pencil, a mug, papers and a gold trophy */
export function warRoom(view?: THREE.Texture) {
  const G = new THREE.Group(); const r = rng(61);
  const floor = canvasTex(256, 256, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#8a5a34" : "#7a4e2c"; g.fillRect(0, i * 16, 256, 16); g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(((i * 97) % 256), i * 16, 3, 16); } });
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(5, 5);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({ map: floor, roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl);
  const rugT = canvasTex(256, 192, (g) => { g.fillStyle = "#26407a"; g.fillRect(0, 0, 256, 192); g.strokeStyle = "#e2b53a"; g.lineWidth = 6; g.strokeRect(12, 12, 232, 168); g.lineWidth = 2; g.strokeRect(22, 22, 212, 148); });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(9, 6.5), new THREE.MeshStandardMaterial({ map: rugT, roughness: 0.9 })); rug.rotation.x = -Math.PI / 2; rug.position.y = 0.01; G.add(rug);
  const wallTex = canvasTex(256, 256, (g) => { g.fillStyle = "#efdcb4"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#e5cd9e"; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 12, 256);
    g.fillStyle = "rgba(200,150,60,0.35)"; for (let y = 16; y < 256; y += 64) for (let x = 22; x < 256; x += 64) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 3 : 7; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(6, 2);
  const wall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 }), wood = flat("#6a3e22", 0.5), gold = flat("#e2b53a", 0.3);
  holedWall(G, (w, h) => { const t = wallTex.clone(); t.repeat.set((6 * w) / 14, (2 * h) / 4.6); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }); }, 14, 4.6, 0.3, -4.5, 1.9, 4.5, 1.5, 3.7);
  box(G, 0.3, 4.6, 12, wall, -6.5, 0, 0); box(G, 0.3, 4.6, 12, wall, 6.5, 0, 0);
  box(G, 14, 1.3, 0.36, wood, 0, 0, -4.45); box(G, 0.36, 1.3, 12, wood, -6.45, 0, 0); box(G, 0.36, 1.3, 12, wood, 6.45, 0, 0);
  box(G, 14, 0.1, 0.42, gold, 0, 1.3, -4.42);
  // window with red curtains on a brass rod
  outside(G, view, 3.2, 3.2, -13, 18, 13.5);
  const wf = flat("#f4f0e4", 0.5); box(G, 2.8, 0.14, 0.2, wf, 3.2, 1.45, -4.25); box(G, 2.8, 0.14, 0.2, wf, 3.2, 3.65, -4.25); box(G, 0.12, 2.2, 0.2, wf, 3.2, 1.5, -4.25); box(G, 2.6, 0.1, 0.2, wf, 3.2, 2.55, -4.25);
  const curT = canvasTex(64, 256, (g) => { g.fillStyle = "#24345e"; g.fillRect(0, 0, 64, 256); for (let x = 0; x < 64; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, "rgba(0,0,0,0.25)"); gr.addColorStop(0.5, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0.25)"); g.fillStyle = gr; g.fillRect(x, 0, 16, 256); } });
  for (const x of [1.55, 4.85]) { box(G, 0.75, 3.7, 0.22, new THREE.MeshStandardMaterial({ map: curT, roughness: 0.9 }), x, 0.4, -4.15); const tie = mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 16), gold); tie.position.set(x, 1.9, -4.02); G.add(tie); }
  const rod = cyl(G, 0.04, 0.04, 4.4, gold, 0, 0, 0, 8); rod.rotation.z = Math.PI / 2; rod.position.set(3.2, 4.15, -4.12);
  // a portrait of a jet in a gold frame, a clock
  const pic = canvasTex(256, 192, (g) => { const sk = g.createLinearGradient(0, 0, 0, 192); sk.addColorStop(0, "#3a7ad0"); sk.addColorStop(1, "#cfe4f4"); g.fillStyle = sk; g.fillRect(0, 0, 256, 192);
    g.fillStyle = "#f2c040"; g.beginPath(); g.moveTo(40, 110); g.lineTo(200, 90); g.lineTo(215, 96); g.lineTo(200, 104); g.lineTo(60, 122); g.fill(); g.beginPath(); g.moveTo(120, 100); g.lineTo(90, 150); g.lineTo(110, 150); g.lineTo(150, 102); g.fill(); g.beginPath(); g.moveTo(52, 112); g.lineTo(40, 80); g.lineTo(54, 80); g.lineTo(70, 110); g.fill(); });
  box(G, 2.0, 1.5, 0.08, gold, -3.0, 2.0, -4.3); const pp = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.25), new THREE.MeshStandardMaterial({ map: pic, roughness: 0.7 })); pp.position.set(-3.0, 2.75, -4.25); G.add(pp);
  const clk = canvasTex(128, 128, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = "#5a3a1a"; g.stroke(); g.strokeStyle = "#222"; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.moveTo(64, 64); g.lineTo(92, 70); g.stroke(); });
  const ck = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32), new THREE.MeshBasicMaterial({ map: clk })); ck.position.set(-0.6, 3.6, -4.3); G.add(ck);
  // flags on gold poles, a big red chair at the head of the table
  for (const [x, c] of [[-5.2, "#2f5aa8"], [-4.4, "#c8352b"]] as [number, string][]) { cyl(G, 0.04, 0.04, 2.8, gold, x, 0, -3.9, 8); const ball = mesh(new THREE.SphereGeometry(0.07, 10, 8), gold); ball.position.set(x, 2.85, -3.9); G.add(ball);
    const fg = new THREE.PlaneGeometry(0.9, 0.6, 8, 1); const FP = fg.attributes.position as THREE.BufferAttribute; for (let k = 0; k < FP.count; k++) FP.setZ(k, 0.06 * Math.sin((FP.getX(k) + 0.45) * 6)); fg.computeVertexNormals();
    const f = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8 })); f.position.set(x + 0.47, 2.4, -3.9); G.add(f); }
  const chair = new THREE.Group(); chair.position.set(0, 0, -2.55); G.add(chair); const velvet = flat("#6a3a22", 0.45);
  box(chair, 1.0, 0.5, 0.9, velvet, 0, 0, 0, 0.08); box(chair, 1.1, 1.9, 0.18, velvet, 0, 0.5, -0.4, 0.08); box(chair, 1.2, 0.12, 0.24, gold, 0, 2.4, -0.4, 0.04);
  for (const sx of [-1, 1]) { cyl(chair, 0.05, 0.05, 2.5, gold, sx * 0.58, 0, -0.42, 8); const k2 = mesh(new THREE.SphereGeometry(0.08, 10, 8), gold); k2.position.set(sx * 0.58, 2.55, -0.42); chair.add(k2); }
  // the table
  const T = TABLE_Y; box(G, 6.4, T - 0.12, 3.4, wood, 0, 0, 0, 0.05); box(G, 6.6, 0.12, 3.6, flat("#4a2a16", 0.5), 0, T - 0.12, 0, 0.03);
  for (const s of [-1, 1]) box(G, 6.6, 0.05, 0.1, gold, 0, T, s * 1.78);
  const model = new THREE.Group(); model.position.set(0, T, 0); G.add(model);
  const mp = new THREE.Mesh(new THREE.PlaneGeometry(MAP_W, MAP_D), new THREE.MeshStandardMaterial({ map: mapTex(), roughness: 0.85 })); mp.rotation.x = -Math.PI / 2; mp.position.y = 0.004; mp.receiveShadow = true; model.add(mp);
  const onMap = (wx: number, wz: number): [number, number] => [(wx - MODEL_C[0]) / 260, (wz - MODEL_C[1]) / 260];
  // little model towns: blocks of warm plastered houses (shuttered windows, an arched door) with red gable roofs on a pale street plate, a church
  const prism = new THREE.BufferGeometry(); prism.setAttribute("position", new THREE.Float32BufferAttribute([
    -0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 1, 0, 0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 1, 0,
    -0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 1, 0, -0.5, 0, 0.5, 0.5, 1, 0, -0.5, 1, 0,
    0.5, 0, -0.5, -0.5, 0, -0.5, -0.5, 1, 0, 0.5, 0, -0.5, -0.5, 1, 0, 0.5, 1, 0], 3)); prism.computeVertexNormals();
  const winT = canvasTex(64, 64, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64);
    for (const y of [10, 31]) for (const x of [12, 38]) { g.fillStyle = "#3f8f5c"; g.fillRect(x - 5, y, 4, 14); g.fillRect(x + 15, y, 4, 14); g.fillStyle = "#4a5a78"; g.fillRect(x, y, 14, 14); g.fillStyle = "#fbf2df"; g.fillRect(x - 1, y + 14, 16, 3); }
    g.fillStyle = "#8a5a3a"; g.beginPath(); g.moveTo(26, 64); g.lineTo(26, 55); g.arc(32, 55, 6, Math.PI, 0); g.lineTo(38, 64); g.fill(); });
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: winT, roughness: 0.8 }), 400), roofs = new THREE.InstancedMesh(prism, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }), 400);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), Cc = new THREE.Color(); let nh = 0;
  const WALLC = ["#f7dca6", "#f8cc5c", "#f5a260", "#f6b48c", "#ee8c80", "#e8aa3a", "#f0bc70", "#c5d684"], ROOFC = ["#d6433a", "#c9503e", "#e0603a", "#b8402e"];
  const plateT = canvasTex(128, 128, (g) => { g.fillStyle = "#d8d0bc"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#b4ab98"; for (let k = 0; k <= 128; k += 32) { g.fillRect(k - 2, 0, 4, 128); g.fillRect(0, k - 2, 128, 4); } });
  const boxes: number[][] = [];
  const town = (cx: number, cz: number, cols: number, rows: number, ry: number, church: boolean, seed: number) => {
    const tr2 = rng(seed), cell = 0.072, W2 = cols * cell, D2 = rows * cell, grp = new THREE.Group(); grp.position.set(cx, 0, cz); grp.rotation.y = ry; model.add(grp);
    const pt = plateT.clone(); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(cols / 4, rows / 4); pt.needsUpdate = true;
    box(grp, W2 + 0.03, 0.006, D2 + 0.03, new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9 }), 0, 0.002, 0);
    boxes.push([cx, cz, Math.hypot(W2, D2) / 2 + 0.06]);
    grp.updateMatrixWorld(true);
    const local = new THREE.Matrix4();
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      if (church && i === Math.floor(cols / 2) && j === Math.floor(rows / 2)) continue;
      for (const [ox, oz] of [[-0.017, -0.017], [0.017, -0.017], [-0.017, 0.017], [0.017, 0.017]]) { if (tr2() < 0.12 || nh >= 400) continue;
        const x = -W2 / 2 + (i + 0.5) * cell + ox, z = -D2 / 2 + (j + 0.5) * cell + oz, w = 0.026 + tr2() * 0.006, h = 0.022 + tr2() * 0.02, a = (tr2() < 0.5 ? 0 : Math.PI / 2);
        Q.setFromEuler(E.set(0, a, 0)); local.compose(P.set(x, 0.006 + h / 2, z), Q, S.set(w, h, w)); walls.setMatrixAt(nh, M.multiplyMatrices(grp.matrix, local)); walls.setColorAt(nh, Cc.set(WALLC[Math.floor(tr2() * WALLC.length)]));
        local.compose(P.set(x, 0.006 + h, z), Q, S.set(w * 1.15, w * 0.55, w * 1.12)); roofs.setMatrixAt(nh, M.multiplyMatrices(grp.matrix, local)); roofs.setColorAt(nh, Cc.set(ROOFC[Math.floor(tr2() * ROOFC.length)])); nh++; } }
    if (church) { const ch = new THREE.Group(); ch.position.set(-W2 / 2 + (Math.floor(cols / 2) + 0.5) * cell, 0.006, -D2 / 2 + (Math.floor(rows / 2) + 0.5) * cell); grp.add(ch);
      box(ch, 0.05, 0.035, 0.03, flat("#b8574a", 0.7), 0, 0, 0); const cr = mesh(prism, flat("#5a3a3a", 0.6)); cr.scale.set(0.055, 0.02, 0.034); cr.position.set(0, 0.035, 0); ch.add(cr);
      box(ch, 0.018, 0.07, 0.018, flat("#c8685a", 0.7), -0.03, 0, 0); const sp = mesh(new THREE.ConeGeometry(0.014, 0.045, 4), flat("#3a4a5a", 0.5)); sp.rotation.y = Math.PI / 4; sp.position.set(-0.03, 0.092, 0); ch.add(sp); }
  };
  town(-2.15, 0.62, 7, 4, 0.05, true, 3);      // home town near the general's end
  town(0.55, -1.18, 9, 2, 0, true, 5);         // a long town along the far edge
  town(-0.55, 0.15, 3, 3, -0.2, false, 7);     // a village by the river
  town(1.85, 0.62, 4, 3, 0.1, false, 9);       // a village over the border
  walls.count = roofs.count = nh; walls.castShadow = roofs.castShadow = true; model.add(walls, roofs);
  // tiny trees in clumps
  const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 }), 420); let nt = 0;
  const [rx0, , rz0] = modelPt(ENEMY[0], 0, ENEMY[2]);
  const clear = (x: number, z: number) => Math.abs(x) < 2.7 && Math.abs(z) < 1.3 && Math.hypot(x - rx0, z - rz0) > 0.42 && !boxes.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br)
    && !(x > 1.3 && z > 1.05) && !(x < -2.2 && z > 0.85);
  for (let k = 0; k < 40; k++) { const cx = (r() - 0.5) * 5.4, cz = (r() - 0.5) * 2.6; if (!clear(cx, cz)) continue; for (let i = 0; i < 14 && nt < 420; i++, nt++) { const x = cx + (r() - 0.5) * 0.24, z = cz + (r() - 0.5) * 0.16, s2 = 0.016 + r() * 0.014;
    trees.setMatrixAt(nt, M.compose(P.set(x, s2 * 0.9, z), Q.identity(), S.set(s2, s2 * 1.1, s2))); trees.setColorAt(nt, Cc.set(["#2f8a2e", "#3a9a34", "#47a83a", "#23702c"][i % 4])); } }
  trees.count = nt; trees.castShadow = true; model.add(trees);
  // the enemy radar model, two model jets on stands
  const [mx, my, mz] = modelPt(ENEMY[0], 0, ENEMY[2]);
  const tr = new THREE.Group(); tr.scale.setScalar(0.0095); tr.position.set(mx, my - T, mz); model.add(tr); radarStation(tr, 0, 0, 0, true);
  const j1 = jet("gold"); j1.scale.setScalar(0.025); j1.position.set(-1.9, 0.55, 0.35); model.add(j1);
  const j2 = jet("dipper"); j2.scale.setScalar(0.025); j2.position.set(-0.9, 0.22, -0.4); j2.rotation.z = 0.25; model.add(j2);
  for (const j of [j1, j2]) { cyl(model, 0.006, 0.006, j.position.y, flat("#cfd4dc", 0.3), j.position.x, 0, j.position.z, 6); cyl(model, 0.05, 0.05, 0.01, flat("#3a2a1a", 0.5), j.position.x, 0, j.position.z, 16); }
  // a ruler, a red pencil, a mug, papers, a brass lamp, a gold trophy
  const rulT = canvasTex(512, 48, (g) => { g.fillStyle = "#f2e6b8"; g.fillRect(0, 0, 512, 48); g.strokeStyle = "#3a2a1a"; g.lineWidth = 2; for (let x = 4; x < 512; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, x % 40 === 4 ? 22 : 12); g.stroke(); } });
  const rul = box(model, 1.2, 0.006, 0.09, [flat("#e8dca8", 0.6), flat("#e8dca8", 0.6), new THREE.MeshStandardMaterial({ map: rulT, roughness: 0.6 }), flat("#e8dca8", 0.6), flat("#e8dca8", 0.6), flat("#e8dca8", 0.6)], -0.4, 0.004, 1.15); rul.rotation.y = 0.35;
  const pen = new THREE.Group(); pen.position.set(0.5, 0.012, 1.25); pen.rotation.y = -0.6; model.add(pen); const pb = cyl(pen, 0.009, 0.009, 0.32, flat("#d23a2e", 0.4), 0, 0, 0, 8); pb.rotation.z = Math.PI / 2; pb.position.set(0, 0, 0);
  const tip = mesh(new THREE.ConeGeometry(0.009, 0.04, 8), flat("#e9c9a0", 0.6)); tip.rotation.z = -Math.PI / 2; tip.position.set(0.18, 0, 0); pen.add(tip);
  cyl(model, 0.055, 0.05, 0.12, flat("#f4f4f4", 0.5), -2.75, 0, -1.25, 14); const cof = cyl(model, 0.05, 0.05, 0.004, flat("#4a2a16", 0.3), -2.75, 0.115, -1.25, 14); void cof;
  for (let k = 0; k < 4; k++) { const sh = box(model, 0.42, 0.006, 0.3, flat("#fbfaf4", 0.8), 2.55 + k * 0.01, 0.004 + k * 0.006, -1.3 + k * 0.012); sh.rotation.y = 0.1 * k - 0.15; }
  const lampG = new THREE.Group(); lampG.position.set(-2.8, 0, 1.25); model.add(lampG); cyl(lampG, 0.08, 0.1, 0.03, gold, 0, 0, 0, 14); const arm = cyl(lampG, 0.01, 0.01, 0.4, gold, 0, 0.03, 0, 6); arm.rotation.z = 0.2;
  const shade = mesh(new THREE.ConeGeometry(0.1, 0.12, 16, 1, true), flat("#2e6a4a", 0.5)); shade.position.set(-0.08, 0.42, 0); shade.rotation.z = -0.5; lampG.add(shade);
  const troph = new THREE.Group(); troph.position.set(-2.4, 0, -1.2); model.add(troph); cyl(troph, 0.07, 0.09, 0.08, flat("#3a2a1a", 0.5), 0, 0, 0, 16); cyl(troph, 0.012, 0.012, 0.16, gold, 0, 0.08, 0, 8);
  const tj = jet("gold"); tj.scale.setScalar(0.022); tj.position.set(0, 0.27, 0); tj.rotation.z = 0.35; troph.add(tj);
  G.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.receiveShadow = !m.userData.noShadow; m.castShadow = !m.userData.noShadow; } });
  return { G, j1, j2 };
}
