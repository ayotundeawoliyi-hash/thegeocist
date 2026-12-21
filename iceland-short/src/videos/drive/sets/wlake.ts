// The lake (shots 30-31): Ron fishing from his boat at a wooden pier on a glittering summer lake.
// Real planar-reflection water (wlake_water.ts), a shoreline heightfield with a splat-blended PBR ground (pebble beach,
// wet mud, grass, forest floor; Poly Haven CC0 textures) that continues under the clear shallows, partly sunk mossy
// rocks, reed beds with cattails, grass tufts, ferns and shrubs, Poly Haven firs at the shore and an instanced spruce
// forest that climbs the far hills, rolling distant ridges in aerial haze, and a weathered wooden pier (Poly Haven
// modular_wooden_pier) with cleats, mooring lines, a lifebuoy and dock clutter. Ron's boat (wlake_boat.ts) is moored on
// the pier's lake side and bobs; its lines and the ripples follow it. Summer sky (Poly Haven kloofendal_48d_partly_cloudy
// puresky, CC0, remapped so the sun sits 20 deg up at world azimuth LAKE_SUN.az) lights and reflects everything.
//
// API
//   buildLake(root) -> LakeInstance { root, update(ctx), boat, ron, at }   (SetModule-style: call update every frame)
//     at.boat      boat origin on the water (world), at.stern / at.bow / at.dockEnd / at.ronHead  handy camera targets
//     ron          seated Ron card group (in the deck chair). ron.userData.setFace("blink" | "m_happy" | "wink" | ...)
//   LAKE_SUN       { az, el } world sun direction (atan2(x, z) azimuth, elevation deg); lakeSunAz(pos, look) -> Shot.sunAz
//   applyLakeLook(scene, camPos)  sky dome, environment, sun colour/intensity, hemisphere, haze (call in update)
//   LAKE_SET       SetModule "lake" (no shots; the lead adds shots 30-31 with lakeShot()/its own cams)
//   lakeShot(key, a, cam, extra)  ShotSpec with the lake's sun direction, shadow box and DOF defaults
//   seatedCard(who, face, head)   a lit character card sitting (legs folded under the coverall hem), turns to camera
import * as THREE from "three";
import { staticFile } from "remotion";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SetModule, ShotSpec, Cam, Ctx, V3 } from "../core";
import { ctex } from "../kit";
import { needPH, ph } from "./phProps";
import { needTex, phMat } from "./winterTown";
import { preloadActor, createActor, Actor, Pose } from "./wactor";
import { LakeWater, bakeDepth } from "./wlake_water";
import { makeBoat, bobBoat, makeTrailer, ropeMat, cleat, BOAT, BoatApi } from "./wlake_boat";

const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
needPH(["modular_wooden_pier", "lifebuoy", "rock_moss_set_01", "boulder_01", "rock_07", "rock_09", "fir_sapling", "shrub_02", "shrub_04", "fern_02",
  "tree_stump_01", "dead_tree_trunk", "life_jacket", "rubber_boots", "wooden_bucket_01", "metal_jerrycan", "metal_toolbox", "grass_medium_02", "lateral_sea_marker", "wooden_crate_01"]);
needTex(["sparse_grass", "river_small_rocks", "brown_mud_leaves_01", "forest_ground_04", "bark_brown_02", "leafy_grass", "rocky_terrain_02"]);
const TX = new Map<string, THREE.Texture>();
for (const f of ["sky_summer.jpg", "waternormals.jpg"]) PRE.push(new THREE.TextureLoader().loadAsync(staticFile("winter/wlake/" + f)).then((t) => { TX.set(f, t); }).catch((e) => console.warn("lake tex", f, e)));
// the Poly Haven texture loader in winterTown keeps the 2k maps; read them back for the splat shader
const phTex = (name: string, kind: "diff" | "nor_gl") => { const m = phMat(name, 1); return (kind === "diff" ? m.map : m.normalMap) as THREE.Texture | null; };

// ------------------------------------------------------------------------------------------------------------ sun & sky
export const LAKE_SUN = { az: 30 * Math.PI / 180, el: 14 };   // over the near shore, a little to +x: lights the transom and the starboard side
export const lakeSunDir = () => new THREE.Vector3(Math.sin(LAKE_SUN.az) * Math.cos(LAKE_SUN.el * Math.PI / 180), Math.sin(LAKE_SUN.el * Math.PI / 180), Math.cos(LAKE_SUN.az) * Math.cos(LAKE_SUN.el * Math.PI / 180));
export const lakeSunAz = (pos: V3, look: V3) => LAKE_SUN.az - Math.atan2(look[0] - pos[0], look[2] - pos[2]);
let dome: THREE.Mesh | null = null, domeParent: THREE.Object3D | null = null;
const _cam = new THREE.Vector3();
export function applyLakeLook(scene: THREE.Scene, p: THREE.Vector3) {
  _cam.copy(p);
  const sky = TX.get("sky_summer.jpg");
  if (sky && !sky.userData.ready) { sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = THREE.SRGBColorSpace; sky.userData.ready = true; }
  if (sky) scene.environment = sky;
  if (!dome && sky) {
    // sky only (the photo is a pure sky): sampled by direction with the same equirect mapping as the environment, plus the
    // sun disc and its glow at the light's direction (the photo's own sun area sits higher, behind a cloud edge)
    const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: sky }, sunD: { value: lakeSunDir() } }, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform sampler2D map; uniform vec3 sunD; varying vec3 vD;
        void main(){ vec3 d = normalize(vD); vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
          vec3 c = texture2D(map, uv).rgb; float s = max(0.0, dot(d, normalize(sunD)));
          c += vec3(1.0, 0.86, 0.66) * (pow(s, 12.0) * 0.35 + pow(s, 90.0) * 0.6) + vec3(1.0, 0.95, 0.85) * smoothstep(0.99955, 0.99975, s) * 6.0;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    dome = new THREE.Mesh(new THREE.SphereGeometry(2900, 64, 32), mat);
    dome.renderOrder = -9; dome.frustumCulled = false; dome.userData.noInk = true; dome.userData.lakeSky = true; dome.name = "lakeSky"; }
  // the dome lives under the lake set's root, so it is hidden with the set; drawn after any other sky (winter photo dome)
  const par = domeParent ?? scene; if (dome && dome.parent !== par) par.add(dome);
  if (dome) { dome.position.copy(_cam); if (dome.parent && dome.parent !== scene) dome.parent.worldToLocal(dome.position); dome.visible = true; }
  scene.traverse((o) => { const h = o as THREE.HemisphereLight, d = o as THREE.DirectionalLight;
    if (h.isHemisphereLight) { h.color.set("#bcd3f0"); h.groundColor.set("#a3ab8a"); h.intensity = 1.55; }   // lifted sky + grass bounce: shadows stay readable
    if (d.isDirectionalLight) { d.color.set("#ffe2b8"); d.intensity = 4.1; if (d.shadow) { d.shadow.radius = 2.5; d.shadow.bias = -0.0003; } } });
  (scene as unknown as { environmentIntensity: number }).environmentIntensity = 1.0;
  scene.fog = new THREE.Fog("#bccbdb", 40, 2600);   // haze softens the far shore and hills behind the boat
  // hide the painted world sky / clouds and any other set's photo dome
  for (const o of scene.children) { const m = o as THREE.Mesh;
    if (o === dome || o.userData.lakeSky) continue;
    if ((m.isMesh && (m.material as THREE.Material).type === "ShaderMaterial") || (o.type === "Group" && o.children.length === 26)) o.visible = false; }
}

// ------------------------------------------------------------------------------------------------------------ terrain
const sm = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function hash(x: number, y: number) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x: number, y: number) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x: number, y: number, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
function rng(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export const LAKE = { cx: 0, cz: -190, rx: 430, rz: 206, dockX: -1.2, dockZ0: 21, dockZ1: -2.6, deck: 0.62 };
/** signed distance from the shoreline in metres (> 0 land, < 0 water), approximate */
export function shoreDist(x: number, z: number) {
  const dx = (x - LAKE.cx) / LAKE.rx, dz = (z - LAKE.cz) / LAKE.rz, a = Math.atan2(dz, dx);
  let rho = Math.sqrt(dx * dx + dz * dz);
  const damp = sm(25, 70, Math.hypot(x - LAKE.dockX, z - 16));
  rho -= (0.03 * Math.sin(3 * a + 1) + 0.022 * Math.sin(5 * a + 2.3) + 0.014 * Math.sin(9 * a + 0.7) + 0.02 * (fbm(x * 0.01, z * 0.01, 3) - 0.5)) * damp;
  rho += 0.006 * Math.sin(x * 0.09 + 1) * (1 - damp) * 0.6;
  // a wooded headland reaching in from the left
  rho += 0.2 * Math.exp(-(((x + 165) / 70) ** 2 + ((z + 62) / 30) ** 2));
  const rEff = 1 / Math.sqrt((Math.cos(a) / LAKE.rx) ** 2 + (Math.sin(a) / LAKE.rz) ** 2);
  return (rho - 1) * rEff * 0.98;
}
export function groundH(x: number, z: number) {
  const d = shoreDist(x, z);
  const isl = Math.exp(-(((x - 120) / 22) ** 2 + ((z + 250) / 13) ** 2));   // island rises out of deep water
  if (d < 0) { const bed = -Math.min(9, 0.085 * -d + 0.0022 * d * d) + 0.12 * (fbm(x * 0.3, z * 0.3, 2) - 0.5);
    return Math.max(bed, -9 + isl * 13.5) ; }
  const far = sm(-120, -260, z);   // beyond the lake centre: real hills
  const beach = 0.42 * sm(0, 5, d) + 0.05 * (fbm(x * 0.5, z * 0.5, 2) - 0.5) * sm(0, 2, d);
  const rise = (1 - far) * (0.06 * Math.max(0, d - 5) * (1 - sm(60, 220, d)) + 12 * sm(60, 220, d) + 24 * sm(200, 600, d) * fbm(x * 0.004 + 3, z * 0.004, 3))
    + far * (130 * (0.45 + 0.75 * fbm(x * 0.0022 + 7, z * 0.0022 + 1, 4)) * (1 - Math.exp(-Math.max(0, d - 4) / 230)));
  const bumps = 1.4 * (fbm(x * 0.05, z * 0.05, 3) - 0.5) * sm(6, 30, d);
  const mtn = 380 * sm(1100, 2400, Math.hypot(x, z + 200)) * fbm(x * 0.0011 + 2, z * 0.0011 + 5, 4) ;
  return beach + rise + bumps + mtn + isl * 4;
}

/** splat ground: 4 Poly Haven layers mixed by a per-vertex weight (grass, pebbles, mud, forest floor), world UVs */
function splatMat() {
  const L = ["sparse_grass", "river_small_rocks", "brown_mud_leaves_01", "forest_ground_04"], tile = [3.2, 1.6, 2.6, 3.6];
  const d = L.map((n) => phTex(n, "diff")), nm = L.map((n) => phTex(n, "nor_gl"));
  const m = new THREE.MeshStandardMaterial({ map: d[0], normalMap: nm[0], roughness: 0.95, envMapIntensity: 0.6 });
  for (const t of [...d, ...nm]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); t.anisotropy = 8; t.needsUpdate = true; }
  m.onBeforeCompile = (sh) => {
    for (let i = 0; i < 4; i++) { sh.uniforms["sd" + i] = { value: d[i] }; sh.uniforms["sn" + i] = { value: nm[i] }; }
    sh.uniforms.tiles = { value: new THREE.Vector4(...tile.map((x) => 1 / x)) };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 splat; varying vec4 vSplat; varying vec3 vWp;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvSplat = splat; vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    const decl = "uniform sampler2D sd0, sd1, sd2, sd3, sn0, sn1, sn2, sn3; uniform vec4 tiles; varying vec4 vSplat; varying vec3 vWp;\n" +
      // anti-tiling: two rotated samples blended by a slow noise
      "vec4 tex2(sampler2D s, vec2 uv){ vec2 uv2 = mat2(0.8,-0.6,0.6,0.8)*uv*0.73 + 0.37; float k = smoothstep(0.3,0.7, sin(vWp.x*0.031+sin(vWp.z*0.047))*0.5+0.5); return mix(texture2D(s, uv), texture2D(s, uv2), k); }\n" +
      "vec4 splatC(){ vec2 p = vWp.xz; vec4 w = vSplat / max(1e-3, dot(vSplat, vec4(1.0))); return tex2(sd0, p*tiles.x)*w.x + tex2(sd1, p*tiles.y)*w.y + tex2(sd2, p*tiles.z)*w.z + tex2(sd3, p*tiles.w)*w.w; }\n" +
      "vec3 splatN(){ vec2 p = vWp.xz; vec4 w = vSplat / max(1e-3, dot(vSplat, vec4(1.0))); return (tex2(sn0, p*tiles.x).xyz*w.x + tex2(sn1, p*tiles.y).xyz*w.y + tex2(sn2, p*tiles.z).xyz*w.z + tex2(sn3, p*tiles.w).xyz*w.w); }\n";
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + decl)
      .replace("vec4 sampledDiffuseColor = texture2D( map, vMapUv );", `vec4 sampledDiffuseColor = splatC();
        // wet band at the waterline and underwater: darker, a little green; dry grass gets a slight warm variation
        float wet = 1.0 - smoothstep(0.02, 0.28, vWp.y);
        sampledDiffuseColor.rgb *= mix(1.0, 0.62, wet);
        sampledDiffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.78, 0.72), smoothstep(0.0, -1.6, vWp.y));`)
      .replace("texture2D( normalMap, vNormalMapUv ).xyz", "splatN()")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.35, (1.0 - smoothstep(0.02, 0.25, vWp.y)) * step(-0.05, vWp.y));");
  };
  m.customProgramCacheKey = () => "lakeSplat"; m.userData.noInk = true; return m;
}
/** heightfield mesh over [x0,x1] x [z0,z1] with a grid that is finer toward (fx, fz) */
function terrainMesh(x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, warp: (u: number) => number, wz: (v: number) => number, hole?: (x: number, z: number) => boolean) {
  const pos: number[] = [], spl: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * warp(i / nx), z = z0 + (z1 - z0) * wz(j / nz);
    let y = groundH(x, z); if (hole && hole(x, z)) y -= 25;
    pos.push(x, y, z); uv.push(x, z);
    const d = shoreDist(x, z), n = fbm(x * 0.08 + 9, z * 0.08, 3), n2 = fbm(x * 0.21, z * 0.21, 2);
    let g = sm(2.5, 6, d) * (0.6 + 0.4 * n2), pb = (1 - sm(1.5, 5, d)) * (d > -6 ? 1 : 0) * (0.8 + 0.4 * n), md = sm(-2, -9, d) + (d > 0 && d < 1.2 ? 0.25 : 0), ff = sm(12, 30, d) * sm(0.45, 0.65, n);
    if (d < -6) { pb = 0.2; md = 1; }
    g *= 1 - ff * 0.8; spl.push(g, pb, md, ff);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("splat", new THREE.Float32BufferAttribute(spl, 4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** far land: forest canopy seen from far away (dark needle clusters with sunlit tops), meadows and rock where steep */
function canopyMat() {
  const t = ctex("wl_canopy", 512, 512, (g, r) => { g.fillStyle = "#1f3324"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { const x = r() * 512, y = r() * 512, s = 5 + r() * 12, v = r();
      const gr = g.createRadialGradient(x - s * 0.3, y - s * 0.4, 1, x, y, s); gr.addColorStop(0, v > 0.85 ? "#5f7a3e" : v > 0.4 ? "#3e5a34" : "#2f4a30"); gr.addColorStop(1, "rgba(16,28,20,0.0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, 6.28); g.fill(); } });
  const tt = t.clone(); tt.repeat.set(1, 1); tt.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map: tt, vertexColors: true, roughness: 1, envMapIntensity: 0.4, fog: false });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp2;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWp2 = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp2;").replace("vec4 sampledDiffuseColor = texture2D( map, vMapUv );", "vec4 sampledDiffuseColor = mix(texture2D(map, vWp2.xz / 38.0), texture2D(map, vWp2.xz / 160.0), 0.5);"); };
  m.customProgramCacheKey = () => "lakeCanopy"; m.userData.noInk = true; return m;
}
function farMesh(hole: (x: number, z: number) => boolean) {
  const N = 150, R = 4200, pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
  const f = (s: number) => Math.sign(s) * R * Math.pow(Math.abs(s), 2.1);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = f(i / N * 2 - 1), z = -200 + f(j / N * 2 - 1); let y = groundH(x, z); if (hole(x, z)) y -= 30;
    pos.push(x, y, z); uv.push(x / 40, z / 40);
    const d = shoreDist(x, z), steep = Math.min(1, Math.abs(groundH(x + 6, z) - groundH(x - 6, z)) / 9 + Math.abs(groundH(x, z + 6) - groundH(x, z - 6)) / 9);
    const meadow = sm(0.62, 0.72, fbm(x * 0.006, z * 0.006, 3)) * (1 - sm(250, 500, y)), rock = sm(0.55, 0.9, steep) + sm(260, 380, y) * 0.8, shore = 1 - sm(0, 8, d);
    let c = new THREE.Color(0.7, 0.85, 0.7); c.lerp(new THREE.Color(0.95, 1.0, 0.55), meadow * 0.7); c.lerp(new THREE.Color(1.1, 1.05, 1.0), Math.min(1, rock) * 0.8); c.lerp(new THREE.Color(1.0, 0.95, 0.8), shore * 0.5);
    if (d < 0) c.setRGB(0.4, 0.45, 0.4); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// --------------------------------------------------------------------------------------------------------- vegetation
/** reed clump: tapered, bending blades (green to straw) + a few cattail stalks with brown heads */
function reedClump(seed: number) {
  const r = rng(seed), pos: number[] = [], col: number[] = [], idx: number[] = [];
  const blade = (bx: number, bz: number, h: number, w: number, lean: number, az: number, c0: THREE.Color, c1: THREE.Color) => {
    const base = pos.length / 3, S = 5, dx = Math.cos(az), dz = Math.sin(az), px = -dz, pz = dx;
    for (let s = 0; s <= S; s++) { const t = s / S, y = h * t, off = lean * t * t * h, ww = w * (1 - t * 0.92);
      const cx = bx + dx * off, cz = bz + dz * off; pos.push(cx - px * ww, y, cz - pz * ww, cx + px * ww, y, cz + pz * ww); const c = c0.clone().lerp(c1, t); col.push(c.r, c.g, c.b, c.r, c.g, c.b); }
    for (let s = 0; s < S; s++) { const a = base + s * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
  const green = new THREE.Color("#4c6a2c"), straw = new THREE.Color("#a59a5a"), dark = new THREE.Color("#2f4420");
  const n = 34 + Math.floor(r() * 20);
  for (let i = 0; i < n; i++) { const a = r() * 6.28, rr = Math.sqrt(r()) * 0.45; blade(Math.cos(a) * rr, Math.sin(a) * rr, 0.9 + r() * 1.0, 0.012 + r() * 0.01, 0.05 + r() * 0.25, r() * 6.28, dark, r() > 0.7 ? straw : green); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  // cattails
  const parts: THREE.BufferGeometry[] = [g];
  for (let i = 0; i < 4 + Math.floor(r() * 4); i++) { const a = r() * 6.28, rr = r() * 0.3, h = 1.3 + r() * 0.6, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    const st = new THREE.CylinderGeometry(0.004, 0.006, h, 5); st.translate(x, h / 2, z); const hd = new THREE.CapsuleGeometry(0.018, 0.13, 3, 6); hd.translate(x, h - 0.12, z); const tip = new THREE.CylinderGeometry(0.001, 0.003, 0.12, 4); tip.translate(x, h + 0.02, z);
    for (const [gg, c] of [[st, green], [hd, new THREE.Color("#4a2e18")], [tip, straw]] as [THREE.BufferGeometry, THREE.Color][]) { const cc: number[] = []; for (let k = 0; k < gg.attributes.position.count; k++) cc.push(c.r, c.g, c.b); gg.setAttribute("color", new THREE.Float32BufferAttribute(cc, 3)); gg.deleteAttribute("uv"); parts.push(gg.index ? gg.toNonIndexed() : gg); } }
  parts[0] = parts[0].toNonIndexed();
  return mergeGeometries(parts);
}
/** grass tuft: 14 curved blades */
function grassTuft(seed: number, h = 0.32) {
  const r = rng(seed), pos: number[] = [], col: number[] = [];
  const c0 = new THREE.Color("#3c5a22"), c1 = new THREE.Color("#8da04a"), c2 = new THREE.Color("#b5ad6a");
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, rr = r() * 0.08, bx = Math.cos(a) * rr, bz = Math.sin(a) * rr, hh = h * (0.5 + r() * 0.7), lean = 0.2 + r() * 0.5, az = r() * 6.28, w = 0.006 + r() * 0.005;
    const dx = Math.cos(az), dz = Math.sin(az), px = -dz, pz = dx, top = r() > 0.85 ? c2 : c1, S = 3; let prev: number[] | null = null;
    for (let s = 0; s <= S; s++) { const t = s / S, y = hh * t, off = lean * t * t * hh, ww = w * (1 - t), cx = bx + dx * off, cz = bz + dz * off;
      const cur = [cx - px * ww, y, cz - pz * ww, cx + px * ww, y, cz + pz * ww];
      if (prev) { const cA = c0.clone().lerp(top, (s - 1) / S), cB = c0.clone().lerp(top, t);
        pos.push(...prev.slice(0, 3), ...cur.slice(0, 3), ...prev.slice(3), ...prev.slice(3), ...cur.slice(0, 3), ...cur.slice(3));
        col.push(cA.r, cA.g, cA.b, cB.r, cB.g, cB.b, cA.r, cA.g, cA.b, cA.r, cA.g, cA.b, cB.r, cB.g, cB.b, cB.r, cB.g, cB.b); }
      prev = cur; } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.set(N.getX(i) * 0.35, 1, N.getZ(i) * 0.35).normalize(); N.setXYZ(i, v.x, v.y, v.z); }   // grass: lit like a soft lawn, not like flat ribbons
  return g;
}
/** spruce built like the real thing: a tapering trunk with whorls of drooping needle sprays (each spray a flattened,
 *  tapered blade that sags then lifts at the tip), darker inside, fresh growth lighter at the tips, a thin leader on top.
 *  Normalised to 1 m tall (scale per instance). detail 1 ~ 1.4k tris (mid ground), 0 ~ 90 tris (far hills). */
function setCol(g: THREE.BufferGeometry, c: THREE.Color) { const a: number[] = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(c.r, c.g, c.b); g.setAttribute("color", new THREE.Float32BufferAttribute(a, 3)); }
const vegM = (k: string, o: THREE.MeshStandardMaterialParameters = {}) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, ...o }); m.userData.noInk = true; m.name = k; return m; };
// impostor trees: 8 views round each tree (every 45 deg), baked offline in Blender (Cycles: albedo x AO with alpha, and
// tangent-space normals) from Poly Haven CC0 models: fir_sapling_medium a / b / c (young spruce-firs, 8.7 / 7.7 / 5.8 m)
// and tree_small_02 (a leafy broadleaf). Instanced quads turn round their own up axis to face the camera and show the
// baked view nearest the camera's bearing; lit by the sun, sky and environment through the baked normals.
const IMPS: Record<string, { zmin: number; top: number; scale: number }> = {
  fira: { zmin: -0.138, top: 8.738, scale: 9.054 }, firb: { zmin: -0.168, top: 7.677, scale: 8.002 }, firc: { zmin: -0.202, top: 5.754, scale: 6.722 },
  birch: { zmin: -0.074, top: 4.533, scale: 8.73 } };
const IMPT = new Map<string, THREE.Texture>();
for (const tag of Object.keys(IMPS)) for (const k of ["col", "nor"]) PRE.push(new THREE.TextureLoader().loadAsync(staticFile(`winter/wlake/imp_${tag}_${k}.png`)).then((t) => { IMPT.set(tag + k, t); }).catch((e) => console.warn("lake impostor", tag, k, e)));
/** a quad for one impostor tree, normalised so the tree's top is at y = 1 (scale an instance by the tree height) */
function impostorGeo(tag: string) { const m = IMPS[tag], h = m.scale / m.top, w = (h * 2) / 3; return new THREE.PlaneGeometry(w, h).translate(0, h / 2 + m.zmin / m.top, 0); }
function impostorMat(tag: string, tint: string) {
  const col = IMPT.get(tag + "col") ?? null, nor = IMPT.get(tag + "nor") ?? null;
  if (col) { col.colorSpace = THREE.SRGBColorSpace; col.anisotropy = 4; }
  if (nor) { nor.colorSpace = THREE.NoColorSpace; nor.anisotropy = 4; }
  const m = new THREE.MeshStandardMaterial({ map: col, normalMap: nor, alphaTest: 0.42, roughness: 0.82, color: tint, envMapIntensity: 0.8, fog: false });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <uv_vertex>", `#include <uv_vertex>
        #ifdef USE_INSTANCING
          vec3 impC = (inverse(modelMatrix * instanceMatrix) * vec4(cameraPosition, 1.0)).xyz;
        #else
          vec3 impC = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        #endif
        float impYaw = atan(impC.x, impC.z), impCs = cos(impYaw), impSn = sin(impYaw);
        float impI = mod(floor(impYaw / 0.78539816 + 0.5) + 8.0, 8.0), impCol = mod(impI, 4.0), impRow = floor(impI / 4.0);
        vec2 impUv = vec2((uv.x + impCol) * 0.25, (uv.y + 1.0 - impRow) * 0.5);
        #ifdef USE_MAP
          vMapUv = impUv;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv = impUv;
        #endif`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(impSn, 0.0, impCs);")
      .replace("#include <begin_vertex>", "vec3 transformed = vec3(position.x * impCs, position.y, -position.x * impSn);");
  };
  m.customProgramCacheKey = () => "lakeImpostor"; m.userData.noInk = true; return m;
}

// ------------------------------------------------------------------------------------------------------------- Ron
// Ron is the shared actor rig (wactor.ts): seated in the deck chair (hips on the sling, thighs level, knees square, boots
// flat on the deck), right hand on the cork grip of his rod in the gunwale holder, left hand on his thigh.
preloadActor("ron", ["rest", "blink", "talk", "m_happy", "m_happy_blink", "m_happy_talk", "m_sleep", "m_wink", "m_smirk", "m_smirk_blink"]);
/** the chair sling's top above the deck (seat plane 0.32 minus the sag) */
export const RON_SEAT_H = 0.295;

// -------------------------------------------------------------------------------------------------------------- build
export type LakeInstance = { root: THREE.Group; update: (ctx: Ctx) => void; boat: THREE.Group; ron: Actor; ronPose: Pose; ronTip: { k: number }; water: LakeWater;
  at: { boat: THREE.Vector3; stern: THREE.Vector3; bow: THREE.Vector3; dockEnd: THREE.Vector3; ronHead: THREE.Vector3 } };

export function buildLake(root: THREE.Group): LakeInstance {
  const R = new THREE.Group(); R.name = "lake"; root.add(R); domeParent = R;
  const rand = rng(77);
  // ---- ground: fine shoreline mesh + far hills with a hole under the fine area
  const NX0 = -150, NX1 = 150, NZ0 = -48, NZ1 = 95;
  const inFine = (x: number, z: number) => x > NX0 + 2 && x < NX1 - 2 && z > NZ0 + 2 && z < NZ1 - 2;
  const near = new THREE.Mesh(terrainMesh(NX0, NX1, NZ0, NZ1, 300, 190, (u) => 0.5 + Math.sign(u - 0.5) * 0.5 * Math.pow(Math.abs(2 * u - 1), 1.35), (v) => Math.pow(v, 1.25)), splatMat());
  near.receiveShadow = true; near.castShadow = true; near.userData.noInk = true; R.add(near);
  const far = new THREE.Mesh(farMesh(inFine), canopyMat()); far.receiveShadow = true; far.userData.noInk = true; R.add(far);
  far.geometry.computeBoundingBox(); console.warn("lake far", JSON.stringify(far.geometry.boundingBox), far.geometry.attributes.position.count);
  // ---- water
  const depth = bakeDepth(groundH, [NX0, NZ0, NX1 - NX0, 60], [600, 120]);
  const nrm = TX.get("waternormals.jpg") ?? new THREE.Texture(); nrm.wrapS = nrm.wrapT = THREE.RepeatWrapping; nrm.colorSpace = THREE.NoColorSpace; nrm.needsUpdate = true;
  const water = new LakeWater({ size: 9000, normals: nrm, depth, deep: "#123a33" }); R.add(water);

  // ---- the pier (Poly Haven modular_wooden_pier: sections 2.25 wide x 2.9 long, deck 2.68 above the section origin)
  const D = new THREE.Group(); R.add(D);
  const SEC = ["modular_wooden_pier_section_01", "modular_wooden_pier_section_02", "modular_wooden_pier_section_03"], SL = 2.9;
  const nSec = Math.round((LAKE.dockZ0 - LAKE.dockZ1) / SL);
  for (let i = 0; i < nSec; i++) { const z = LAKE.dockZ1 + i * SL; phPartLocal(D, "modular_wooden_pier", SEC[(i * 7 + 1) % 3], LAKE.dockX, LAKE.deck - 2.68, z); }
  // dock hardware: cleats on the lake end, a lifebuoy on a post, clutter
  const dockSide = LAKE.dockX + 2.2;
  const dcl: Record<string, THREE.Vector3> = {};
  for (const [nm, z] of [["dA", LAKE.dockZ1 + 0.6], ["dB", LAKE.dockZ1 + 3.4], ["dC", LAKE.dockZ1 + 6.6]] as [string, number][]) { cleat(D, dockSide - 0.12, LAKE.deck + 0.07, z, Math.PI / 2); dcl[nm] = new THREE.Vector3(dockSide - 0.12, LAKE.deck + 0.12, z); }
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.5, 12), phMat("bark_brown_02", 1.2, { bright: 0.9 })); post.position.set(LAKE.dockX + 0.05, LAKE.deck + 0.55, LAKE.dockZ1 + 1.0); post.castShadow = true; post.receiveShadow = true; D.add(post);
  ph(D, "lifebuoy", LAKE.dockX + 0.16, LAKE.deck + 0.95, LAKE.dockZ1 + 1.0, { ry: Math.PI / 2 + 0.2, s: 1 });
  ph(D, "rubber_boots", LAKE.dockX + 0.9, LAKE.deck + 0.07, LAKE.dockZ1 + 5.0, { ry: 0.6 });
  ph(D, "wooden_bucket_01", LAKE.dockX + 0.5, LAKE.deck + 0.07, LAKE.dockZ1 + 4.2, { ry: 0.3 });
  ph(D, "metal_jerrycan", LAKE.dockX + 0.45, LAKE.deck + 0.07, LAKE.dockZ1 + 7.4, { ry: 1.2 });
  ph(D, "metal_toolbox", LAKE.dockX + 1.4, LAKE.deck + 0.07, LAKE.dockZ1 + 8.6, { ry: -0.4 });
  ph(D, "life_jacket", LAKE.dockX + 0.4, LAKE.deck + 0.14, LAKE.dockZ1 + 10.0, { rx: -Math.PI / 2, ry: 0.4 });
  // coiled rope on the deck
  { const pts: THREE.Vector3[] = []; for (let i = 0; i < 160; i++) { const a = i * 0.25, rr = 0.06 + i * 0.0011; pts.push(new THREE.Vector3(Math.cos(a) * rr, 0.012 + (i % 25) * 0.0004, Math.sin(a) * rr)); }
    const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.009, 6), ropeMat()); c.position.set(LAKE.dockX + 1.5, LAKE.deck + 0.07, LAKE.dockZ1 + 2.3); c.castShadow = c.receiveShadow = true; D.add(c); }

  // ---- Ron's boat, moored on the pier's lake side, bow out to the lake; port side to the dock
  const boat = makeBoat({ name: "winter", sold: false, chair: true, rods: true, snow: 0, tilt: 0 });
  const api = boat.userData.api as BoatApi;
  const BX = dockSide + 1.3, BZ = LAKE.dockZ1 + 3.6;
  boat.position.set(BX, 0, BZ); boat.rotation.y = Math.PI / 2; R.add(boat);
  // fenders between hull and dock
  for (const k of [-0.9, 0.6]) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.32, 6, 12), new THREE.MeshPhysicalMaterial({ color: "#1d4fa0", roughness: 0.35, clearcoat: 0.6 })); f.position.set(dockSide + 0.08, 0.36, BZ - k); f.castShadow = true; f.userData.noInk = true; R.add(f); }
  // Ron in his deck chair
  const ron = createActor("ron", { seed: 5 }); boat.add(ron);
  ron.position.copy(api.ronSeat).add(new THREE.Vector3(0, 0, 0.02));
  const ronPose: Pose = { face: "m_happy_blink" }, ronTip = { k: 0 };
  // mooring lines (rebuilt every frame from the moving boat cleats to the dock cleats)
  const lines: { a: string; b: string; mesh: THREE.Mesh }[] = [["sternP", "dB"], ["midP", "dA"], ["bow", "dA"]].map(([a, b]) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), ropeMat()); m.castShadow = true; m.userData.noInk = true; R.add(m); return { a, b, mesh: m }; });
  // ---- shoreline dressing
  const rocks = ["rock_moss_set_01_rock01", "rock_moss_set_01_rock02", "rock_moss_set_01_rock03", "rock_moss_set_01_rock04", "rock_moss_set_01_rock05", "rock_moss_set_01_rock06"];
  const placeShore = (n: number, dMin: number, dMax: number, xMin: number, xMax: number, f: (x: number, z: number, d: number, i: number) => void, avoidDock = 3.2) => {
    let c = 0, tries = 0; while (c < n && tries++ < n * 60) { const x = xMin + rand() * (xMax - xMin); let z = 16; // walk to the shoreline band along z
      for (let k = 0; k < 18; k++) { const d = shoreDist(x, z); z += d * 0.9; } const target = dMin + rand() * (dMax - dMin); for (let k = 0; k < 10; k++) { z += (shoreDist(x, z) - target) * 0.9; }
      const d = shoreDist(x, z); if (d < dMin - 0.5 || d > dMax + 0.5) continue; if (Math.abs(x - (LAKE.dockX + 1.1)) < avoidDock && z < 26) continue; if (Math.abs(x - BX) < 4 && z < 8) continue; f(x, z, d, c++); } };
  placeShore(26, -2.5, 2.5, -110, 110, (x, z, _d, i) => { const s = 0.35 + rand() * 0.8, y = groundH(x, z); phPartLocal(R, "rock_moss_set_01", rocks[i % 6], x, y - 0.25 * s, z, { ry: rand() * 6.28, s }); }, 4.5);
  placeShore(10, 0.5, 4, -100, 100, (x, z) => ph(R, "boulder_01", x, groundH(x, z) - 0.1, z, { ry: rand() * 6.28, s: 0.7 + rand() * 0.9 }), 4.5);
  placeShore(60, -1, 3, -60, 60, (x, z) => ph(R, rand() > 0.5 ? "rock_07" : "rock_09", x, groundH(x, z) - 0.02, z, { ry: rand() * 6.28, s: 1.5 + rand() * 3.5 }), 2.8);
  placeShore(2, 1.5, 3, -40, 40, (x, z) => ph(R, "dead_tree_trunk", x, groundH(x, z) - 0.05, z, { ry: rand() * 6.28, s: 1.1 }), 6);
  // reeds: instanced clumps in the shallows and at the edge, in beds
  { const geos = [reedClump(3), reedClump(11), reedClump(29)], mats = vegM("reed", { roughness: 0.8 }); const insts = geos.map((g) => new THREE.InstancedMesh(g, mats, 520));
    const cnt = [0, 0, 0], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    const beds: [number, number, number][] = [[-30, 14, 60], [-58, 9, 40], [22, 10, 50], [48, 8, 40], [-90, 18, 50], [80, 16, 45], [-130, 25, 40], [120, 20, 40], [9, 6, 22]];
    for (const [bx, bw, n] of beds) for (let i = 0; i < n; i++) { const x = bx + (rand() - 0.5) * bw * 2; let z = 16; for (let k = 0; k < 20; k++) z += shoreDist(x, z) * 0.9;
      const tgt = -2.4 + rand() * 2.9; for (let k = 0; k < 10; k++) z += (shoreDist(x, z) - tgt) * 0.9; if (Math.abs(x - (LAKE.dockX + 1.1)) < 3.6 && z < 26) continue; if (Math.abs(x - BX) < 4.5 && z < 9) continue;
      const y = Math.min(groundH(x, z), 0.3), j = i % 3; if (cnt[j] >= 520) continue; const s = 0.7 + rand() * 0.6; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28); sc.set(s, s * (0.9 + rand() * 0.4), s);
      m4.compose(new THREE.Vector3(x, y - 0.05, z), q, sc); insts[j].setMatrixAt(cnt[j]++, m4); }
    insts.forEach((m, j) => { m.count = cnt[j]; m.castShadow = true; m.receiveShadow = true; m.userData.noInk = true; R.add(m); }); }
  // grass tufts on the land near the pier, Poly Haven grass clumps by the path
  { const geos = [grassTuft(5), grassTuft(9, 0.4), grassTuft(17, 0.26)], mat = vegM("grass", { roughness: 0.9 }); const N = 3200; const insts = geos.map((g) => new THREE.InstancedMesh(g, mat, N));
    const cnt = [0, 0, 0], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    for (let i = 0; i < N * 3; i++) { const x = -70 + rand() * 140, z = 8 + rand() * 50, d = shoreDist(x, z); if (d < 2.2 || d > 45) continue; if (fbm(x * 0.15, z * 0.15, 2) < 0.38 && d > 6) continue;
      if (Math.abs(x - (LAKE.dockX + 1.1)) < 1.5 && z < 26) continue; const j = i % 3; if (cnt[j] >= N) continue; const s = 0.8 + rand() * 0.8;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28); sc.set(s, s, s); m4.compose(new THREE.Vector3(x, groundH(x, z) - 0.01, z), q, sc); insts[j].setMatrixAt(cnt[j]++, m4); }
    insts.forEach((m, j) => { m.count = cnt[j]; m.receiveShadow = true; m.castShadow = false; m.userData.noInk = true; R.add(m); }); }
  for (let i = 0; i < 40; i++) { const x = -14 + rand() * 28, z = 19 + rand() * 12; if (shoreDist(x, z) < 2.5) continue; ph(R, "grass_medium_02", x, groundH(x, z) - 0.01, z, { ry: rand() * 6.28, s: 1.6 + rand() }); }
  for (let i = 0; i < 26; i++) { const x = -60 + rand() * 120, z = 26 + rand() * 30; if (shoreDist(x, z) < 8) continue; ph(R, "fern_02", x, groundH(x, z) - 0.02, z, { ry: rand() * 6.28, s: 1.2 + rand() * 0.8 }); }
  for (let i = 0; i < 18; i++) { const x = -80 + rand() * 160, z = 24 + rand() * 26; if (shoreDist(x, z) < 6 || Math.abs(x) < 6) continue; ph(R, rand() > 0.5 ? "shrub_02" : "shrub_04", x, groundH(x, z) - 0.03, z, { ry: rand() * 6.28, s: 0.9 + rand() * 0.7 }); }
  ph(R, "tree_stump_01", -9, groundH(-9, 27), 27, { ry: 1 });
  // trees: Poly Haven firs near the pier (young spruces), a mixed spruce + birch shore forest, and spruces over every hill
  for (const [x, z, s] of [[-13, 31, 6.0], [10, 33, 6.8], [-24, 37, 7.2]] as [number, number, number][]) ph(R, "fir_sapling", x, groundH(x, z) - 0.05, z, { ry: rand() * 6.28, s });
  { const TAGS = ["fira", "firb", "firc", "birch"], NMID = [320, 320, 220, 110], NFAR = [4200, 4200, 2600, 1400];
    const mats = TAGS.map((t) => impostorMat(t, t === "birch" ? "#a9b890" : "#8a9a82")), geos = TAGS.map((t) => impostorGeo(t));
    const mid = TAGS.map((_t, j) => new THREE.InstancedMesh(geos[j], mats[j], NMID[j])), farMats = TAGS.map((t) => impostorMat(t, t === "birch" ? "#9aa88a" : "#8a9d8c")), farI = TAGS.map((_t, j) => new THREE.InstancedMesh(geos[j], farMats[j], NFAR[j]));
    const cm = [0, 0, 0, 0], cf = [0, 0, 0, 0], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), cc = new THREE.Color();
    const put = (x: number, z: number, h: number, inst: THREE.InstancedMesh, i: number, wk = 1) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28); const w = h * (0.85 + rand() * 0.3) * wk; sc.set(w, h, w); m4.compose(new THREE.Vector3(x, groundH(x, z) - 0.12, z), q, sc); inst.setMatrixAt(i, m4);
      const v = 0.82 + rand() * 0.3; inst.setColorAt(i, cc.setRGB(v * (0.96 + rand() * 0.08), v, v * (0.92 + rand() * 0.1))); };
    // shore forest: spruce-firs of all three shapes, broadleaves in the clearings and along the water
    for (let i = 0; i < 30000; i++) { const x = -150 + rand() * 300, z = -110 + rand() * 210, d = shoreDist(x, z); if (d < 6 || d > 120) continue;
      if (Math.abs(x - LAKE.dockX) < 15 && z < 40 && z > 0) continue; const dens = fbm(x * 0.035, z * 0.035, 3); if (dens < 0.38) continue;
      const broad = (d < 24 && rand() < 0.35) || (dens < 0.45 && rand() < 0.4), j = broad ? 3 : i % 3; if (cm[j] >= NMID[j]) continue;
      put(x, z, broad ? 8 + rand() * 5 : [15, 13, 10][j] + rand() * 9, mid[j], cm[j]++, broad ? 1.2 : 1); }
    // the far hills: dense forest up to the bare tops, thinning with height
    for (let i = 0; i < 200000 && cf.reduce((a, b) => a + b, 0) < NFAR.reduce((a, b) => a + b, 0); i++) { const a = rand() * 6.28, rr = 0.98 + Math.pow(rand(), 1.4) * 1.6; const x = LAKE.cx + Math.cos(a) * LAKE.rx * rr, z = LAKE.cz + Math.sin(a) * LAKE.rz * rr * 1.7;
      if (inFine(x, z) || z > 60) continue; const d = shoreDist(x, z), y = groundH(x, z); if (d < 4 || y > 250 + 40 * fbm(x * 0.01, z * 0.01, 2)) continue; if (fbm(x * 0.012, z * 0.012, 3) < 0.36) continue;
      const j = rand() < 0.14 ? 3 : Math.floor(rand() * 3); if (cf[j] >= NFAR[j]) continue; put(x, z, j === 3 ? 10 + rand() * 6 : 14 + rand() * 12, farI[j], cf[j]++, j === 3 ? 1.2 : 1); }
    mid.forEach((m, j) => { m.count = cm[j]; m.castShadow = false; m.receiveShadow = true; m.userData.noInk = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; R.add(m); });
    farI.forEach((m, j) => { m.count = cf[j]; m.castShadow = false; m.receiveShadow = false; m.userData.noInk = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; R.add(m); }); }
  // a channel marker far out, a neighbour's dock and a red boathouse on the far side of the bay for scale
  ph(R, "lateral_sea_marker", 46, -0.9, -70, { s: 0.55, ry: 0.4 });

  // ---- animation
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  const at = { boat: new THREE.Vector3(BX, 0, BZ), stern: new THREE.Vector3(BX, 0.6, BZ + BOAT.L / 2), bow: new THREE.Vector3(BX, 0.9, BZ - BOAT.L / 2), dockEnd: new THREE.Vector3(LAKE.dockX + 1.1, LAKE.deck, LAKE.dockZ1), ronHead: new THREE.Vector3() };
  const update = (ctx: Ctx) => {
    // the scene: walk up every frame (on the very first frame the world group is not yet mounted in the R3F scene)
    let sc: THREE.Object3D = root; while (sc.parent) sc = sc.parent;
    applyLakeLook(sc as THREE.Scene, ctx.cam.position);
    { const f = (sc as THREE.Scene).fog as THREE.Fog; console.warn("lakedbg", sc.type, f?.near, f?.far, root.parent?.type, root.parent?.parent?.type, JSON.stringify(sc.children.map((c) => c.type + ":" + (c.visible ? 1 : 0) + ":" + ((c as THREE.Mesh).material as THREE.Material)?.type + ":" + c.children.length)), JSON.stringify(root.parent?.children.map((c) => c.type + ":" + (c.visible ? 1 : 0) + ":" + ((c as THREE.Mesh).material as THREE.Material)?.type + ":" + c.children.length + ":" + c.renderOrder))); }
    const t = ctx.t;
    boat.position.set(BX, 0, BZ); boat.rotation.set(0, Math.PI / 2, 0); boat.userData.base = undefined; bobBoat(boat, t, 1);
    // bobBoat rotates about local axes after the yaw: re-apply as yaw then roll/pitch
    const rx = boat.rotation.x, rz = boat.rotation.z; boat.rotation.set(0, 0, 0); boat.rotateY(Math.PI / 2); boat.rotateX(rx); boat.rotateZ(rz);
    boat.updateMatrixWorld(true); api.update(t);
    for (const l of lines) { tmpA.copy(api.cleats[l.a]).applyMatrix4(boat.matrixWorld); tmpB.copy(dcl[l.b]); R.worldToLocal(tmpA); D.localToWorld(tmpB); R.worldToLocal(tmpB);
      const pts: THREE.Vector3[] = []; const L0 = tmpA.distanceTo(tmpB); for (let i = 0; i <= 14; i++) { const s = i / 14, p = tmpA.clone().lerp(tmpB, s); p.y -= Math.sin(Math.PI * s) * (0.08 + 0.05 * L0); pts.push(p); }
      l.mesh.geometry.dispose(); l.mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.011, 6); }
    // sun for the glitter (world light direction from the lake's sun)
    water.tick(t, lakeSunDir(), new THREE.Color("#ffe2b8"));
    // ripples: the hull (heave makes rings), the bobber, two dock piles
    const bw = boat.localToWorld(new THREE.Vector3(-1.2, 0, 0)); water.setRipple(0, bw.x, bw.z, 0.05, 0); const bf = boat.localToWorld(new THREE.Vector3(1.4, 0, 0)); water.setRipple(1, bf.x, bf.z, 0.04, 1.3);
    const bb = api.bobber.getWorldPosition(new THREE.Vector3()); water.setRipple(2, bb.x, bb.z, 0.06, 2.1);
    water.setRipple(3, LAKE.dockX + 0.1, LAKE.dockZ1 + 0.2, 0.025, 0.5); water.setRipple(4, LAKE.dockX + 2.1, LAKE.dockZ1 + 0.2, 0.025, 2.5);
    ron.pose = { heading: 0, legs: "sit", sit: { height: RON_SEAT_H, floor: 0 }, right: { obj: api.rodGrip, hand: "fist" }, left: null, ...ronPose };
    ron.update(t, ctx.cam); ron.headWorld(at.ronHead);
    if (ronTip.k > 0.001) {   // tip of the cap: the left hand pinches the bill (a little in front of and above the head centre)
      const hw = at.ronHead.clone(), cw = ctx.cam.getWorldPosition(new THREE.Vector3()), toC = cw.sub(hw).setY(0).normalize();
      const brim = hw.addScaledVector(toC, 0.13).add(new THREE.Vector3(0, 0.1 + 0.03 * Math.sin(Math.PI * ronTip.k), 0));
      const lap = ron.localToWorld(new THREE.Vector3(0.12, RON_SEAT_H + 0.12, 0.3));
      ron.pose = { ...ron.pose, left: { at: lap.lerp(brim, Math.sin(Math.PI * Math.min(1, ronTip.k)) ** 0.6), hand: "pinch" }, nod: 0.25 * Math.sin(Math.PI * ronTip.k) };
      ron.update(t, ctx.cam); ron.headWorld(at.ronHead); }
  };
  R.traverse((o) => { if ((o as THREE.Mesh).isMesh && o !== water) { o.userData.noInk = true; } });
  return { root: R, update, boat, ron, ronPose, ronTip, water, at };
}
/** one piece of a Poly Haven kit with its node transform kept relative to the kit origin removed (like phPart, plus opts) */
function phPartLocal(parent: THREE.Object3D, kit: string, part: string, x: number, y: number, z: number, o: { ry?: number; s?: number } = {}) {
  const g = ph(new THREE.Group(), kit, 0, 0, 0), src = g.getObjectByName(part), out = new THREE.Group();
  if (src) { const c = src.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); out.add(c); }
  out.position.set(x, y, z); out.rotation.y = o.ry ?? 0; out.scale.setScalar(o.s ?? 1); out.userData.noInk = true; parent.add(out); return out;
}

// ------------------------------------------------------------------------------------------------------------- shots
export const lakeShot = (key: string, a: number, cam: (u: number, t: number) => Cam, extra: Partial<ShotSpec> = {}): ShotSpec => {
  const probe = cam(0.5, a + 0.5);
  return { key, a, tod: "day", sunAz: lakeSunAz(probe.pos, probe.look), sunEl: LAKE_SUN.el, shadowR: 14, autoDrivers: false, cam, ...extra } as ShotSpec;
};
export const LAKE_SET: SetModule = { name: "lake", ink: 0.0001, grade: { sat: -0.05, con: 0.02, bright: 0.02, vig: 0.14, bloom: 0.45, ao: 2.0, film: true },
  build: (root) => { const L = buildLake(root); return { root: L.root, update: L.update }; }, shots: [] };
export const LAKE_TRAILER = makeTrailer;
