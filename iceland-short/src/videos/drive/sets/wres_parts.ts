// Parts for the residential hill (wres.ts): Poly Haven materials with metre UVs, a snow-accumulation shader for any
// PBR material (snow settles on upward faces only), frost for car glass, swept strips that follow the hill (road, curbs,
// sidewalks, snowbanks), procedural bare deciduous trees and spruces (bark-textured branch geometry, needle cards),
// and modelled street / garden props (mailboxes, picket fence, carriage lanterns, sectional garage doors, gutters,
// downpipes, icicles, street name and stop signs, snowman, birdbath).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, fit, LAT, rbox } from "../kit";
import { phMat, needTex, wbox } from "./winterTown";

needTex(["snow_02", "snow_03", "weathered_plank_siding", "white_planks_clean", "concrete_pavement", "brushed_concrete", "leafy_grass", "bark_brown_02",
  "stacked_stone_wall", "asphalt_snow", "concrete_floor_02", "roof_slates_02", "red_brick_03", "herringbone_parquet", "laminate_floor_02", "asphalt_02", "dark_wooden_planks"]);

export const rnd = (seed: number) => { let s = (Math.abs(Math.floor(seed * 7919)) % 2147483646) + 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const mc = new Map<string, THREE.Material>();
/** cached material by key */
export function cm<T extends THREE.Material>(key: string, f: () => T): T { let m = mc.get(key) as T | undefined; if (!m) { m = f(); m.userData.noInk = true; mc.set(key, m); } return m; }
/** cached Poly Haven material: tile = metres per repeat (geometry UVs in metres) */
export const PM = (name: string, tile: number, o: Parameters<typeof phMat>[2] = {}, key = "") => cm(`ph:${name}:${tile}:${key}:${JSON.stringify(o)}`, () => phMat(name, tile, o));
export const paint = (c: string, rough = 0.55, metal = 0) => cm(`pt:${c}:${rough}:${metal}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, envMapIntensity: 0.8 }));
export const iceMat = () => cm("ice", () => new THREE.MeshPhysicalMaterial({ color: "#5f707e", roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.5, envMapIntensity: 2.2, depthWrite: false }));

// ---------------------------------------------------------------- snow accumulation shader
export const NOISE = `
float wr_h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float wr_n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wr_h(i), wr_h(i + vec3(1,0,0)), f.x), mix(wr_h(i + vec3(0,1,0)), wr_h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(wr_h(i + vec3(0,0,1)), wr_h(i + vec3(1,0,1)), f.x), mix(wr_h(i + vec3(0,1,1)), wr_h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float wr_f(vec3 p){ return 0.5 * wr_n(p) + 0.25 * wr_n(p * 2.03) + 0.125 * wr_n(p * 4.01) + 0.0625 * wr_n(p * 8.05); }`;
/** A copy of a PBR material whose upward-facing surfaces carry settled snow (amount 0..1; 0 = the original look). */
export function snowify<T extends THREE.Material>(base: T, amount = 1, lo = 0.3, hi = 0.72): T {
  const m = base.clone() as T & { onBeforeCompile: THREE.Material["onBeforeCompile"] };
  const u = { uSnow: { value: amount } };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSnow = u.uSnow;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSnowW;").replace("#include <project_vertex>", `#include <project_vertex>
      vec4 swp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        swp = instanceMatrix * swp;
      #endif
      vSnowW = (modelMatrix * swp).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uSnow; varying vec3 vSnowW;" + NOISE).replace("#include <lights_physical_fragment>", `
      { vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz); float nz = wr_f(vSnowW * 2.7);
        float s = smoothstep(${lo.toFixed(3)}, ${hi.toFixed(3)}, wN.y + (nz - 0.5) * 0.45) * uSnow;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.93, 0.97) * (0.93 + 0.1 * nz), s);
        roughnessFactor = mix(roughnessFactor, 0.72, s); metalnessFactor = mix(metalnessFactor, 0.0, s); }
      #include <lights_physical_fragment>`);
  };
  m.customProgramCacheKey = () => `wsnow${lo}${hi}`;
  m.userData.snow = u.uSnow; m.userData.noInk = true; return m;
}
/** Swap every mesh material under o for a snow-carrying copy (one copy per source material). */
export function snowifyTree(o: THREE.Object3D, amount = 1, lo = 0.3, hi = 0.72) {
  if (amount <= 0) return o;
  const map = new Map<THREE.Material, THREE.Material>();
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return;
    const sw = (x: THREE.Material) => { if (!(x as THREE.MeshStandardMaterial).isMeshStandardMaterial) return x; let y = map.get(x); if (!y) { y = snowify(x, amount, lo, hi); map.set(x, y); } return y; };
    m.material = Array.isArray(m.material) ? m.material.map(sw) : sw(m.material); });
  return o;
}

/** Frosted car glass: crystalline frost (object-space fbm + fine fern lines) over the tinted glass; amber dash light still glows through. */
export function frostGlass(amount = 1) {
  const m = new THREE.MeshPhysicalMaterial({ color: "#0a1015", roughness: 0.05, transparent: true, opacity: 0.36, envMapIntensity: 2.0, clearcoat: 1, clearcoatRoughness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const u = { uFrost: { value: amount } };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFrost = u.uFrost;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vFr;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFr = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uFrost; varying vec3 vFr;" + NOISE).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      { float a = wr_f(vFr * 5.0), b = wr_f(vFr * 23.0 + 7.0), c = abs(sin((wr_f(vFr * 9.0) * 6.0 + vFr.x * 3.0) * 9.0));
        float f = clamp(0.55 + (a - 0.5) * 1.3 + (b - 0.5) * 0.5 + (1.0 - smoothstep(0.0, 0.18, c)) * 0.22, 0.0, 1.0) * uFrost;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.86, 0.92) * (0.85 + 0.3 * b), f);
        diffuseColor.a = mix(diffuseColor.a, 0.62 + 0.25 * b, f); roughnessFactor = mix(roughnessFactor, 0.5, f); }`);
  };
  m.customProgramCacheKey = () => "wfrost"; m.userData.frost = u.uFrost; m.userData.noInk = true; return m;
}

// ---------------------------------------------------------------- swept strips
/** Sweep a cross-section (points [x, y] ordered -x -> +x over the top) along z from z0 to z1; y is added to yAt(z).
 *  UV: u = metres along the profile, v = metres along z. prof may change with z (noise, taper). */
export function sweepZ(prof: (z: number) => [number, number][], z0: number, z1: number, step: number, yAt: (z: number) => number) {
  const n = Math.max(1, Math.ceil((z1 - z0) / step)), pos: number[] = [], uv: number[] = [], idx: number[] = []; let m = 0;
  for (let j = 0; j <= n; j++) {
    const z = z0 + ((z1 - z0) * j) / n, p = prof(z), y0 = yAt(z); m = p.length; let u = 0;
    for (let i = 0; i < m; i++) { if (i) u += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); pos.push(p[i][0], y0 + p[i][1], z); uv.push(u, z); }
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i, b = a + 1, c = a + m, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const M = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], p?: THREE.Object3D, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; o.userData.noInk = true; p?.add(o); return o; };
/** World-UV box (metres) centred at x, y, z. */
export const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, cast = true) => { const o = M(wbox(w, h, d), m, p, cast); o.position.set(x, y, z); return o; };
/** Rounded box centred at x, y, z. */
export const rb = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, r?: number) => { const o = M(rbox(w, h, d, r), m, p); o.position.set(x, y, z); return o; };
export const cylM = (p: THREE.Object3D, r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 12) => { const o = M(new THREE.CylinderGeometry(r0, r1, h, seg), m, p); o.position.set(x, y, z); return o; };

/** Merge a static group's meshes per material (keeps the shared materials, drops extra attributes). */
export function mergeStatic(G: THREE.Object3D) {
  G.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(G.matrixWorld).invert(), by = new Map<THREE.Material, { g: THREE.BufferGeometry; cast: boolean; ro: number }[]>(), keep: THREE.Object3D[] = [];
  G.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || o === G) return; if (Array.isArray(m.material) || (m as THREE.InstancedMesh).isInstancedMesh || o.userData.keep || m.onBeforeRender.toString().length > 30) { keep.push(o); return; }
    const vc = !!(m.material as THREE.MeshStandardMaterial).vertexColors;
    let g = m.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", ...(vc ? ["color"] : [])].includes(k)) g.deleteAttribute(k);
    if (vc && !g.attributes.color) g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals(); if (g.index) g = g.toNonIndexed();
    const a = by.get(m.material) ?? []; a.push({ g, cast: m.castShadow, ro: m.renderOrder }); by.set(m.material, a); });
  const out = new THREE.Group(); out.userData = { ...G.userData };
  for (const [mat, list] of by) { const mg = mergeGeometries(list.map((l) => l.g)); if (!mg) continue; const o = M(mg, mat, out, list.some((l) => l.cast)); o.renderOrder = Math.max(...list.map((l) => l.ro)); }
  for (const k of keep) { k.updateMatrixWorld(true); const mw = new THREE.Matrix4().multiplyMatrices(inv, k.matrixWorld); k.parent?.remove(k); mw.decompose(k.position, k.quaternion, k.scale); out.add(k); }
  return out;
}

// ---------------------------------------------------------------- trees
/** a sprig of young leaves (or blossoms) with alpha, for the spring trees */
const leafTex = (blossom: boolean) => ctex("wres_leaf" + blossom, 128, 128, (g, r) => {
  g.clearRect(0, 0, 128, 128); g.strokeStyle = "#5a4a30"; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 128); g.lineTo(64, 40); g.stroke();
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.2, d = 18 + r() * 34, x = 64 + Math.cos(a) * d * 0.8, y = 70 + Math.sin(a) * d;
    if (blossom) { for (let p = 0; p < 5; p++) { const pa = (p / 5) * Math.PI * 2; g.fillStyle = `rgb(${245 + r() * 10},${190 + r() * 30},${208 + r() * 25})`; g.beginPath(); g.ellipse(x + Math.cos(pa) * 5, y + Math.sin(pa) * 5, 5, 3.5, pa, 0, 7); g.fill(); } g.fillStyle = "#e6b83a"; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
    else { g.fillStyle = `rgb(${120 + r() * 50},${175 + r() * 40},${60 + r() * 30})`; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.beginPath(); g.ellipse(0, 0, 5 + r() * 3, 10 + r() * 5, 0, 0, 7); g.fill(); g.fillStyle = "rgba(60,90,30,0.4)"; g.fillRect(-0.6, -9, 1.2, 18); g.restore(); } }
});
const barkMat = (snow: number) => cm(`bark${snow}`, () => snowify(phMat("bark_brown_02", 1, { color: "#b8aa9a", nscale: 1.4 }), snow, 0.38, 0.8));
const UP = new THREE.Vector3(0, 1, 0);
function segGeo(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, seg: number) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, true), uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 2 * Math.PI * (r0 + r1)) / 2 / 0.7, (uv.getY(i) * L) / 0.7);
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1))); return g;
}
/** A bare deciduous tree (maple/oak habit) of height ~H: bark-textured branching geometry with snow on the upper sides.
 *  season "spring" adds fresh buds and small leaves at the twig tips (blossom = pink flowers instead). */
export function bareTree(seed: number, H: number, snow: number, spring: "" | "leaf" | "blossom" = "") {
  const r = rnd(seed), geos: THREE.BufferGeometry[] = [], tips: [THREE.Vector3, THREE.Vector3][] = [], MAXD = 4;
  const rec = (p: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
    const n = depth === 0 ? 4 : 2; let cur = p.clone(), d = dir.clone(), rr = rad; const pts: THREE.Vector3[] = [cur.clone()];
    for (let i = 0; i < n; i++) {
      d.add(new THREE.Vector3((r() - 0.5) * 0.35, (r() - 0.5) * 0.2 + (depth > 1 ? 0.06 : 0.12), (r() - 0.5) * 0.35)).normalize();
      const nx = cur.clone().addScaledVector(d, len / n), r1 = rr * (depth === 0 ? 0.86 : 0.7);
      geos.push(segGeo(cur, nx, depth === 0 && i === 0 ? rr * 1.35 : rr, r1, depth === 0 ? 9 : depth === 1 ? 6 : depth === 2 ? 5 : 4)); cur = nx; rr = r1; pts.push(cur.clone());
    }
    if (depth >= MAXD) { tips.push([cur, d]); return; }
    const kids = depth === 0 ? 5 : 3 + (r() < 0.4 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const t = depth === 0 ? 0.45 + 0.55 * (k / (kids - 1)) : 0.35 + r() * 0.65, at = pts[Math.min(pts.length - 1, Math.round(t * n))];
      const side = new THREE.Vector3(Math.cos(k * 2.4 + seed + r()), 0, Math.sin(k * 2.4 + seed + r())), ang = 0.45 + r() * 0.5;
      const nd = d.clone().multiplyScalar(Math.cos(ang)).addScaledVector(side, Math.sin(ang)).normalize();
      if (depth >= 2) nd.y -= 0.1 * r();
      rec(at, nd.normalize(), len * (0.62 + r() * 0.14), Math.max(0.006, rad * (depth === 0 ? 0.5 : 0.56)), depth + 1);
    }
    if (depth === 0) tips.push([cur, d]);
  };
  rec(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), H * 0.42, H * 0.028, 0);
  const G = new THREE.Group(); const wood = M(mergeGeometries(geos)!, barkMat(snow), G); wood.userData.keep = true;
  if (spring) {
    const leaf = new THREE.PlaneGeometry(0.22, 0.22).translate(0, 0.08, 0), cols = spring === "blossom" ? ["#ffffff", "#fff2f6", "#ffe9f0"] : ["#ffffff", "#eef7e4", "#f4fbe8"];
    const lm = cm("leafM" + spring, () => { const m = new THREE.MeshStandardMaterial({ map: leafTex(spring === "blossom"), alphaTest: 0.4, roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.6 }); return m; });
    const per = 5, im = new THREE.InstancedMesh(leaf, lm, tips.length * per), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    im.customDepthMaterial = cm("leafD" + spring, () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex(spring === "blossom"), alphaTest: 0.4, side: THREE.DoubleSide }));
    let i = 0; for (const [p, d] of tips) for (let k = 0; k < per; k++) {
      const off = d.clone().multiplyScalar(-0.25 * r()).add(new THREE.Vector3((r() - 0.5) * 0.35, (r() - 0.3) * 0.25, (r() - 0.5) * 0.35));
      q.setFromEuler(new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3)); const s = 0.7 + r() * 0.8; mtx.compose(p.clone().add(off), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, mtx); im.setColorAt(i, c.set(cols[Math.floor(r() * cols.length)])); i++;
    }
    im.castShadow = true; im.receiveShadow = true; im.userData.noInk = true; G.add(im);
  }
  return G;
}

const spruceTex = () => ctex("wres_spruce", 256, 512, (g, r) => {
  g.clearRect(0, 0, 256, 512);
  const needles = (x0: number, y0: number, x1: number, y1: number, len: number, w: number) => {
    const n = Math.hypot(x1 - x0, y1 - y0) / 2.2;
    for (let i = 0; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, L = len * (1 - 0.55 * t);
      for (const s of [-1, 1]) { const a = Math.atan2(y1 - y0, x1 - x0) + s * (0.9 + r() * 0.4); const sh = 18 + r() * 30;
        g.strokeStyle = `rgb(${sh * 0.5 + 18},${sh + 48},${sh * 0.6 + 30})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } }
  };
  // main stem from the bottom (trunk end) to the tip, side shoots, then needles over everything
  g.strokeStyle = "#4a3626"; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 512); g.lineTo(128, 10); g.stroke();
  for (let k = 0; k < 9; k++) { const y = 470 - k * 50, L = 100 - k * 9; for (const s of [-1, 1]) { const x1 = 128 + s * L * 0.95, y1 = y - L * 0.55;
    g.strokeStyle = "#4f3a29"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(128, y); g.lineTo(x1, y1); g.stroke(); needles(128, y, x1, y1, 16, 2); } }
  needles(128, 512, 128, 6, 22, 2.4);
});
const spruceMat = (snow: number) => cm(`spruce${snow}`, () => snowify(new THREE.MeshStandardMaterial({ map: spruceTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.86, envMapIntensity: 0.5, color: "#cfd9cc" }), snow, 0.2, 0.55));
const spruceDepth = () => cm("spruceDepth", () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: spruceTex(), alphaTest: 0.45, side: THREE.DoubleSide }));
/** A spruce of height H: tapered bark trunk + drooping needle branch cards in whorls (snow settles on the upper cards). */
export function spruce(seed: number, H: number, snow: number) {
  const r = rnd(seed + 3), cards: THREE.BufferGeometry[] = [], G = new THREE.Group();
  const trunk = M(mergeGeometries([segGeo(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, H * 0.55, 0), H * 0.03, H * 0.016, 7), segGeo(new THREE.Vector3(0, H * 0.55, 0), new THREE.Vector3(0, H, 0), H * 0.016, 0.01, 5)])!, barkMat(snow), G);
  trunk.userData.keep = true;
  const base = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), mtx = new THREE.Matrix4();
  const N = Math.round(H * 3.2);
  for (let k = 0; k < N; k++) {
    const t = k / (N - 1), y = H * (0.12 + 0.86 * t), L = Math.max(0.25, (H - y) * 0.46 + 0.2) * (0.85 + r() * 0.3), m = Math.max(4, Math.round(9 - t * 4)), off = r() * 6.3;
    for (let i = 0; i < m; i++) {
      const a = off + (i / m) * Math.PI * 2, droop = -0.18 - 0.5 * (1 - t) * r() - 0.15;
      Y.set(Math.cos(a), droop, Math.sin(a)).normalize();
      for (const flat of [true, false]) {
        Z.copy(UP).addScaledVector(Y, -UP.dot(Y)).normalize(); if (!flat) Z.cross(Y).normalize();
        X.crossVectors(Y, Z).normalize(); const w = L * (flat ? 0.62 : 0.42);
        mtx.makeBasis(X.clone().multiplyScalar(w), Y.clone().multiplyScalar(L), Z).setPosition(Math.cos(a) * 0.04, y, Math.sin(a) * 0.04);
        cards.push(base.clone().applyMatrix4(mtx));
      }
    }
  }
  for (const s of [0, Math.PI / 2]) { mtx.makeRotationY(s).scale(new THREE.Vector3(0.5, 0.9, 1)).setPosition(0, H * 0.9, 0); cards.push(base.clone().applyMatrix4(mtx)); }
  const c = M(mergeGeometries(cards)!, spruceMat(snow), G); c.customDepthMaterial = spruceDepth(); c.userData.keep = true;
  return G;
}
/** Distant forest: instanced low-poly spruces (jagged drooping tiers, ~140 triangles) whose upper tier faces carry snow. */
const farSpruceGeo = (() => { let g: THREE.BufferGeometry | null = null; return () => {
  if (g) return g; const r = rnd(77), parts: THREE.BufferGeometry[] = [], T = 5, SEG = 7;
  for (let k = 0; k < T; k++) { const y0 = 0.12 + k * 0.17, rad = 0.36 * (1 - k / T) + 0.06, pos: number[] = [], idx: number[] = [];
    pos.push(0, y0 + 0.26, 0); for (let i = 0; i < SEG; i++) { const a = (i / SEG) * Math.PI * 2 + k, rr = rad * (0.75 + 0.5 * r()); pos.push(Math.cos(a) * rr, y0 - 0.02 * r(), Math.sin(a) * rr); }
    pos.push(0, y0 + 0.06, 0);
    for (let i = 0; i < SEG; i++) { const a = 1 + i, b2 = 1 + ((i + 1) % SEG); idx.push(0, b2, a, SEG + 1, a, b2); }
    const t = new THREE.BufferGeometry(); t.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); t.setIndex(idx); parts.push(t.toNonIndexed()); }
  const trunk = new THREE.CylinderGeometry(0.02, 0.03, 0.2, 5, 1, true).translate(0, 0.1, 0).toNonIndexed(); parts.push(trunk);
  for (const p of parts) { p.deleteAttribute("uv"); p.deleteAttribute("normal"); }
  g = mergeGeometries(parts)!; g.computeVertexNormals(); return g; }; })();
export function farForest(spots: [number, number, number, number][], snow: boolean) {
  const mat = cm("farSpruce" + snow, () => snowify(new THREE.MeshStandardMaterial({ color: "#26402f", roughness: 0.92, envMapIntensity: 0.4, flatShading: true }), snow ? 1 : 0, 0.25, 0.6));
  const im = new THREE.InstancedMesh(farSpruceGeo(), mat, spots.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  spots.forEach(([x, y, z, h], i) => { q.setFromAxisAngle(UP, (x * 13.1 + z * 7.7) % 6.28); const w = h * (0.8 + ((x * 7.3 + z) % 1 + 1) % 1 * 0.4); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, w)); im.setMatrixAt(i, m);
    const k = 0.8 + (((x * 3.1 + z * 1.7) % 1) + 1) % 1 * 0.4; im.setColorAt(i, c.setRGB(k, k, k)); });
  im.userData.noInk = true; im.receiveShadow = true; im.castShadow = false; return im;
}

// ---------------------------------------------------------------- props
/** Curbside mailbox: 4x4 post, arched steel box with door, pull, red flag and house number (front faces +x). */
export function mailbox(num: string, color: string, snow: boolean, seed = 1) {
  const G = new THREE.Group(), post = PM("dark_wooden_planks", 0.6, { color: "#a08a72" }), steel = paint(color, 0.45, 0.6);
  box(G, 0.1, 1.05, 0.1, post, 0, 0.525, 0); box(G, 0.5, 0.06, 0.1, post, 0.05, 1.0, 0);
  const sh = new THREE.Shape(); sh.moveTo(-0.085, 0); sh.lineTo(0.085, 0); sh.lineTo(0.085, 0.11); sh.absarc(0, 0.11, 0.085, 0, Math.PI, false); sh.lineTo(-0.085, 0);
  const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.46, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 14 }); bg.rotateY(Math.PI / 2); bg.translate(-0.2, 1.035, 0);
  M(bg, steel, G);
  const door = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false, curveSegments: 14 }); door.rotateY(Math.PI / 2); door.translate(0.265, 1.035, 0); M(door, paint(color, 0.4, 0.6), G);
  rb(G, 0.03, 0.015, 0.05, paint("#c9c2b0", 0.3, 0.9), 0.285, 1.21, 0, 0.006);
  const flag = new THREE.Group(); flag.position.set(-0.05, 1.12, 0.1); rb(flag, 0.02, 0.2, 0.012, paint("#c0221b", 0.4, 0.3), 0, 0.08, 0, 0.004); rb(flag, 0.1, 0.06, 0.012, paint("#c0221b", 0.4, 0.3), -0.05, 0.16, 0, 0.004); flag.rotation.z = seed % 2 ? 0 : -1.4; G.add(flag);
  const t = ctex("wres_mb" + num, 128, 64, (g) => { g.clearRect(0, 0, 128, 64); g.fillStyle = "#f4efe2"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, num, 64, 34, 50, 118, LAT, "900"); });
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5 })); p.position.set(0.04, 1.1, s * 0.092); p.rotation.y = s > 0 ? 0 : Math.PI; p.userData.noInk = true; G.add(p); }
  if (snow) { const c = M(new THREE.CylinderGeometry(0.075, 0.075, 0.44, 14, 1, false, -Math.PI / 2, Math.PI), PM("snow_02", 2), G); c.rotation.z = Math.PI / 2; c.position.set(0.03, 1.2, 0); c.scale.set(1, 1, 0.5); }
  return G;
}

const picketGeo = (() => { let g: THREE.BufferGeometry | null = null; return () => {
  if (g) return g; const s = new THREE.Shape(); s.moveTo(-0.038, 0); s.lineTo(0.038, 0); s.lineTo(0.038, 0.86); s.lineTo(0, 0.95); s.lineTo(-0.038, 0.86); s.closePath();
  g = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 }); g.translate(0, 0, -0.009); return g; }; })();
/** White picket fence along +x from 0 to L, ground height yAt(x); optional gate gap [a, b]. Snow caps on the rails. */
export function picketFence(L: number, yAt: (x: number) => number, snow: boolean, gap?: [number, number]) {
  const G = new THREE.Group(), wood = cm("picket", () => phMat("white_planks_clean", 1.2, { color: "#f2f0ea", rough: 0.6 })), geos: THREE.BufferGeometry[] = [], sg: THREE.BufferGeometry[] = [];
  const ni = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
  const inGap = (x: number) => !!gap && x > gap[0] - 0.05 && x < gap[1] + 0.05;
  for (let x = 0.06; x < L; x += 0.135) if (!inGap(x)) geos.push(picketGeo().clone().translate(x, yAt(x) + 0.06, 0.03));
  for (let x = 0; x <= L + 0.01; x += 2.4) { if (inGap(x)) continue; const y = yAt(x); geos.push(ni(wbox(0.09, 1.1, 0.09).translate(x, y + 0.55, -0.03)), ni(new THREE.ConeGeometry(0.075, 0.08, 4).rotateY(Math.PI / 4).translate(x, y + 1.14, -0.03)));
    if (snow) sg.push(ni(rbox(0.12, 0.05, 0.12, 0.02).clone().translate(x, y + 1.17, -0.03))); }
  if (gap) for (const x of gap) { const y = yAt(x); geos.push(ni(wbox(0.1, 1.15, 0.1).translate(x, y + 0.575, -0.03))); }
  const segs: [number, number][] = gap ? [[0, gap[0]], [gap[1], L]] : [[0, L]];
  for (const [a, b] of segs) for (const h of [0.25, 0.72]) { const n = Math.max(1, Math.ceil((b - a) / 2.4)); for (let i = 0; i < n; i++) { const x0 = a + ((b - a) * i) / n, x1 = a + ((b - a) * (i + 1)) / n, y0 = yAt(x0), y1 = yAt(x1), ang = Math.atan2(y1 - y0, x1 - x0);
    geos.push(ni(wbox(x1 - x0, 0.07, 0.04).rotateZ(ang).translate((x0 + x1) / 2, (y0 + y1) / 2 + h, -0.01)));
    if (snow) sg.push(ni(rbox(x1 - x0, 0.03, 0.05, 0.012).clone().rotateZ(ang).translate((x0 + x1) / 2, (y0 + y1) / 2 + h + 0.05, -0.01))); } }
  M(mergeGeometries(geos.map(ni))!, wood, G);
  if (sg.length) M(mergeGeometries(sg)!, PM("snow_02", 1.5), G);
  return G;
}

/** Carriage lantern (wall sconce): black frame, seeded glass, lit bulb (on = warm glow that blooms). Backplate at z = 0, faces +z. */

// ---------------------------------------------------------------- weathering decals + drifts
/** grime streaks that run down from a window sill (alpha decal, darkens the wall) */
export const streakMat = () => cm("streak", () => new THREE.MeshStandardMaterial({ map: ctex("wres_streak", 128, 256, (g, r) => { g.clearRect(0, 0, 128, 256);
  for (let i = 0; i < 26; i++) { const x = 6 + r() * 116, w = 1 + r() * 5, L = 40 + r() * 210, a = 0.05 + r() * 0.16, gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, `rgba(48,42,34,${a})`); gr.addColorStop(1, "rgba(48,42,34,0)"); g.fillStyle = gr; g.fillRect(x, 0, w, L); }
  const top = g.createLinearGradient(0, 0, 0, 30); top.addColorStop(0, "rgba(40,36,30,0.22)"); top.addColorStop(1, "rgba(40,36,30,0)"); g.fillStyle = top; g.fillRect(0, 0, 128, 30); }), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
/** salt and splash stain band along the base of a wall (white salt tide line over a damp dark band) */
export const stainMat = (salt: boolean) => cm("stain" + salt, () => new THREE.MeshStandardMaterial({ map: ctex("wres_stain" + salt, 512, 64, (g, r) => { g.clearRect(0, 0, 512, 64);
  const gr = g.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, "rgba(40,34,28,0.42)"); gr.addColorStop(0.6, "rgba(40,34,28,0.16)"); gr.addColorStop(1, "rgba(40,34,28,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 64);
  for (let x = 0; x < 512; x += 2) { const y = 22 + 10 * Math.sin(x * 0.05) + 6 * Math.sin(x * 0.17 + 1) + r() * 4; if (salt) { g.fillStyle = `rgba(236,232,222,${0.25 + r() * 0.3})`; g.fillRect(x, y, 2, 2 + r() * 3); }
    if (r() < 0.06) { g.fillStyle = `rgba(30,26,22,${0.1 + r() * 0.2})`; g.fillRect(x, y, 1 + r() * 2, 64 - y); } } }), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
/** a soft wind drift banked against a wall, step or post: highest at the wall, rounded lumpy crest, feathered out over 'depth' */
export function drift(L: number, depth: number, h: number, seed: number, mat: THREE.Material) {
  const r = rnd(seed), nx = Math.max(4, Math.round(L / 0.25)), nz = 6, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const ph1 = r() * 6, ph2 = r() * 6;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / nz, x = (u - 0.5) * L, end = Math.min(1, u * L / 0.6, (1 - u) * L / 0.6), hh = h * (0.75 + 0.25 * Math.sin(x * 2.1 + ph1) + 0.12 * Math.sin(x * 5.3 + ph2)) * Math.sqrt(Math.max(0, end));
    const prof = Math.pow(1 - v, 1.6); pos.push(x, hh * prof - 0.02 * v, v * depth * (0.8 + 0.2 * Math.sin(x * 1.3 + ph2))); uv.push(x, v * depth); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.castShadow = false; o.userData.noInk = true; return o;
}
/** a shovelled snow pile (long lumpy ridge with crumbly ends), length along x, centred, base y = 0 */
export function pile(L: number, w: number, h: number, seed: number, mat: THREE.Material) {
  const r = rnd(seed), nx = Math.max(6, Math.round(L / 0.2)), nz = 8, pos: number[] = [], uv: number[] = [], idx: number[] = [], p1 = r() * 6, p2 = r() * 6;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / nz, x = (u - 0.5) * L, end = Math.min(1, u * L / 0.5, (1 - u) * L / 0.5);
    const hh = h * (0.72 + 0.2 * Math.sin(x * 2.7 + p1) + 0.1 * Math.sin(x * 6.1 + p2) + 0.08 * Math.sin(x * 11.3 + v * 5)) * Math.pow(Math.max(0, end), 0.6), c = 2 * v - 1, ww = w * (0.85 + 0.15 * Math.sin(x * 1.9 + p2));
    pos.push(x, Math.max(0, hh * Math.pow(Math.max(0, 1 - c * c), 0.75) + 0.02 * Math.sin(x * 17 + v * 9) * (1 - Math.abs(c))) - 0.02, c * ww / 2); uv.push(x, c * ww / 2); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.castShadow = true; o.userData.noInk = true; return o;
}
/** scattered ground litter: dead leaves, twigs and grit as one instanced set of small alpha cards lying on y = 0 */
export function litter(spots: [number, number, number][], seed: number) {
  const tex = ctex("wres_litter", 256, 256, (g, r) => { g.clearRect(0, 0, 256, 256);
    for (let q = 0; q < 4; q++) { const ox = (q % 2) * 128, oy = Math.floor(q / 2) * 128; g.save(); g.translate(ox + 64, oy + 64);
      if (q < 2) { g.fillStyle = q ? "#7a4b26" : "#9a6a30"; g.beginPath(); g.ellipse(0, 0, 22, 44, 0.3, 0, 7); g.fill(); g.strokeStyle = "rgba(50,30,15,0.7)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 40); g.lineTo(12, -40); g.stroke(); }
      else if (q === 2) { g.strokeStyle = "#4a3a2c"; g.lineWidth = 5; g.beginPath(); g.moveTo(-50, 30); g.lineTo(40, -26); g.moveTo(5, 2); g.lineTo(30, 28); g.stroke(); }
      else for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${90 + r() * 60},${80 + r() * 50},${70 + r() * 40},0.9)`; g.fillRect((r() - 0.5) * 110, (r() - 0.5) * 110, 2 + r() * 3, 2 + r() * 3); }
      g.restore(); } });
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), uvA = geo.attributes.uv as THREE.BufferAttribute;
  const im = new THREE.InstancedMesh(geo, cm("litterM", () => new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.35, roughness: 0.9, side: THREE.DoubleSide })), spots.length * 4), r = rnd(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  void uvA; // atlas cell chosen per instance through the colour (cheap): keep one atlas, scale cards so each shows mixed bits
  let n = 0; for (const [x, y, z] of spots) for (let k = 0; k < 4; k++) { const s = 0.12 + r() * 0.16; q.setFromAxisAngle(UP, r() * 6.28); m.compose(new THREE.Vector3(x + (r() - 0.5) * 1.2, y + 0.012 + k * 0.001, z + (r() - 0.5) * 1.2), q, new THREE.Vector3(s, 1, s)); im.setMatrixAt(n++, m); }
  im.receiveShadow = true; im.userData.noInk = true; return im;
}

export function lantern(on: boolean) {
  const G = new THREE.Group(), blk = paint("#1c1d20", 0.45, 0.7);
  rb(G, 0.1, 0.2, 0.025, blk, 0, 0, 0.012, 0.008); rb(G, 0.03, 0.03, 0.12, blk, 0, 0.02, 0.07, 0.008);
  const cx = 0.13; rb(G, 0.15, 0.02, 0.15, blk, 0, -0.14, cx, 0.006);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rb(G, 0.012, 0.24, 0.012, blk, dx * 0.065, -0.02, cx + dz * 0.065, 0.003);
  const roof = M(new THREE.ConeGeometry(0.11, 0.08, 4), blk, G); roof.rotation.y = Math.PI / 4; roof.position.set(0, 0.14, cx);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.22, 0.125), cm("lglass" + on, () => new THREE.MeshPhysicalMaterial({ color: on ? "#fff1cf" : "#cfd6dc", roughness: 0.25, transparent: true, opacity: on ? 0.55 : 0.3, emissive: on ? "#ffcf7a" : "#000", emissiveIntensity: on ? 0.9 : 0 })));
  gl.position.set(0, -0.02, cx); gl.userData.noInk = true; G.add(gl);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 8), on ? cm("bulbOn", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd58a").multiplyScalar(3.2) })) : paint("#d8d2c0", 0.3)); bulb.position.set(0, -0.03, cx); G.add(bulb);
  return G;
}

/** Sectional garage door W x H in an opening (front at z = 0, faces +z), 4 panels with raised fields, optional window row.
 *  set(k): 0 closed .. 1 open; the panels run up the vertical track and curve back under the ceiling (real sectional motion). */
export function garageDoor(W: number, H: number, color: string, windows: boolean, seed = 1) {
  const G = new THREE.Group(), nP = 4, ph = H / nP, r = rnd(seed);
  const tex = ctex(`wres_gd${color}`, 256, 256, (g) => { g.fillStyle = color; g.fillRect(0, 0, 256, 256); const gr = g.createLinearGradient(0, 160, 0, 256); gr.addColorStop(0, "rgba(70,60,50,0)"); gr.addColorStop(1, "rgba(70,60,50,0.35)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(80,70,60,${0.03 + r() * 0.05})`; g.fillRect(r() * 256, 150 + r() * 106, 1 + r() * 3, 1 + r() * 6); } });
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.25, envMapIntensity: 0.9 }); mat.userData.noInk = true;
  const glassM = cm("gdglass", () => new THREE.MeshPhysicalMaterial({ color: "#151b20", roughness: 0.05, clearcoat: 1, envMapIntensity: 1.8 }));
  const panels: THREE.Group[] = [];
  const nF = Math.max(2, Math.round(W / 0.62));
  for (let p = 0; p < nP; p++) {
    const P = new THREE.Group(); G.add(P); panels.push(P);
    const geos: THREE.BufferGeometry[] = [];
    const slab = new THREE.BoxGeometry(W, ph - 0.012, 0.045); slab.translate(0, ph / 2, -0.0225); geos.push(slab);
    const fw = (W - 0.12) / nF - 0.06;
    for (let f = 0; f < nF; f++) { const x = -W / 2 + 0.06 + (f + 0.5) * (W - 0.12) / nF;
      if (windows && p === nP - 1) continue;
      const fg = rbox(fw, ph - 0.16, 0.018, 0.007).clone(); fg.translate(x, ph / 2, 0.009); geos.push(fg.index ? fg.toNonIndexed() : fg); }
    M(mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)))!, mat, P);
    if (windows && p === nP - 1) for (let f = 0; f < nF; f++) { const x = -W / 2 + 0.06 + (f + 0.5) * (W - 0.12) / nF; const w = new THREE.Mesh(new THREE.PlaneGeometry(fw, ph - 0.2), glassM); w.position.set(x, ph / 2, 0.004); P.add(w); rb(P, fw + 0.04, 0.03, 0.02, mat, x, 0.1, 0.006, 0.006); rb(P, fw + 0.04, 0.03, 0.02, mat, x, ph - 0.1, 0.006, 0.006); }
    if (p === 0) { rb(P, 0.16, 0.035, 0.035, paint("#2a2b2e", 0.4, 0.8), 0, 0.42, 0.02, 0.01); rb(P, W, 0.025, 0.03, paint("#1b1b1c", 0.9), 0, 0.012, 0.0, 0.008); }
    if (p === 1) { const lk = M(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 14), paint("#b9b4a6", 0.3, 0.9), P); lk.rotation.x = Math.PI / 2; lk.position.set(0, ph * 0.5, 0.01); }
  }
  const set = (k: number) => {
    // each panel's bottom edge travels s metres along the track: straight up to H, then a 0.38 m radius bend, then horizontal back
    const R = 0.38, S = k * (H + 0.2);
    panels.forEach((P, i) => { const s = i * ph + S; let y = s, z = 0, a = 0;
      if (s > H) { const e = s - H, arc = (Math.PI / 2) * R; if (e < arc) { const th = e / R; y = H + Math.sin(th) * R; z = -(1 - Math.cos(th)) * R; a = th; } else { y = H + R; z = -R - (e - arc); a = Math.PI / 2; } }
      P.position.set(0, y, z); P.rotation.x = -a; });
  };
  set(0); G.userData.set = set; return G;
}

/** U-section gutter of length L along x (top edge at y = 0, outer face toward +z) with end caps. */
export function gutter(L: number) {
  const s = new THREE.Shape(); s.moveTo(-0.07, 0); s.lineTo(-0.065, -0.06); s.quadraticCurveTo(-0.05, -0.11, 0, -0.11); s.quadraticCurveTo(0.06, -0.11, 0.07, -0.05); s.lineTo(0.08, 0.005); s.lineTo(0.072, 0.008); s.lineTo(0.062, -0.045);
  s.quadraticCurveTo(0.052, -0.1, 0, -0.1); s.quadraticCurveTo(-0.045, -0.1, -0.056, -0.06); s.lineTo(-0.06, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, curveSegments: 6 }); g.rotateY(Math.PI / 2); g.translate(-L / 2, 0, 0);
  return g;
}
/** Downpipe from y0 (gutter) down to y1 (ground) at the wall: round pipe, top swan-neck, brackets, kick-out shoe + splash block. Wall at z = 0, pipe in front. */
export function downpipe(p: THREE.Object3D, x: number, y0: number, y1: number, zOut: number, m: THREE.Material) {
  const r = 0.035, z = 0.07;
  cylM(p, r, r, y0 - y1 - 0.45, m, x, (y0 - 0.25 + y1 + 0.2) / 2, z, 10);
  const neck = cylM(p, r, r, Math.hypot(zOut - z, 0.2), m, x, y0 - 0.15, (zOut + z) / 2, 10); neck.rotation.x = Math.atan2(zOut - z, 0.2);
  const shoe = cylM(p, r, r * 1.1, 0.25, m, x, y1 + 0.14, z + 0.09, 10); shoe.rotation.x = 1.0;
  for (let y = y1 + 0.6; y < y0 - 0.4; y += 1.5) rb(p, 0.1, 0.03, 0.08, m, x, y, 0.04, 0.008);
  const sb = rb(p, 0.28, 0.05, 0.55, cm("splash", () => phMat("concrete_floor_02", 1, { color: "#cfcac0" })), x, y1 + 0.025, z + 0.35, 0.01); sb.receiveShadow = true;
}
/** A row of icicles hanging from y along x in [a, b] (z fixed). */
export function icicles(p: THREE.Object3D, a: number, b: number, y: number, z: number, seed: number, dens = 6) {
  const r = rnd(seed), geos: THREE.BufferGeometry[] = [], n = Math.round((b - a) * dens);
  for (let i = 0; i < n; i++) { const L = 0.05 + Math.pow(r(), 2.4) * 0.6, c = new THREE.ConeGeometry(0.012 + L * 0.035, L, 6); c.rotateX(Math.PI); c.translate(a + r() * (b - a), y - L / 2, z + (r() - 0.5) * 0.03); geos.push(c); }
  if (geos.length) M(mergeGeometries(geos)!, iceMat(), p, false);
}

/** Street name sign: galvanised pole with two crossed blades (green, white text, reflective border), top at ~3 m. */
export function streetSign(a: string, b: string) {
  const G = new THREE.Group(), galv = paint("#a4a9ad", 0.35, 0.9);
  cylM(G, 0.04, 0.045, 3.0, galv, 0, 1.5, 0, 12); cylM(G, 0.05, 0.05, 0.08, galv, 0, 3.02, 0, 12);
  const blade = (t: string) => ctex("wres_ss" + t, 1024, 192, (g) => { g.fillStyle = "#0d6b3c"; g.fillRect(0, 0, 1024, 192); g.strokeStyle = "#f4f6f2"; g.lineWidth = 10; g.strokeRect(10, 10, 1004, 172);
    g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, 512, 100, 120, 940, LAT, "800"); });
  [[a, 0, 2.78], [b, Math.PI / 2, 2.52]].forEach(([t, ry, y]) => { const s = new THREE.Group(); s.position.set(0, y as number, 0); s.rotation.y = ry as number; G.add(s);
    const tm = new THREE.MeshStandardMaterial({ map: blade(t as string), roughness: 0.35, metalness: 0.2, emissive: "#ffffff", emissiveMap: blade(t as string), emissiveIntensity: 0.12 });
    const pl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.012), [paint("#0d6b3c", 0.4, 0.4), paint("#0d6b3c", 0.4, 0.4), paint("#0d6b3c", 0.4, 0.4), paint("#0d6b3c", 0.4, 0.4), tm, tm]); pl.castShadow = true; pl.userData.noInk = true; s.add(pl);
    rb(s, 0.1, 0.06, 0.06, galv, 0, -0.13, 0, 0.01); });
  return G;
}
/** Octagonal stop sign on a square steel post (faces +z). */
export function stopSign() {
  const G = new THREE.Group(), galv = paint("#9ea3a7", 0.4, 0.9); box(G, 0.05, 2.3, 0.05, galv, 0, 1.15, -0.03);
  const t = ctex("wres_stop", 512, 512, (g) => { g.clearRect(0, 0, 512, 512); const oct = (r: number) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; g.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } g.closePath(); };
    oct(250); g.fillStyle = "#f2f2ee"; g.fill(); oct(232); g.fillStyle = "#b5121b"; g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "STOP", 256, 262, 170, 390, LAT, "800"); });
  const s = new THREE.Mesh(new THREE.CircleGeometry(0.38, 8, Math.PI / 8), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.5, roughness: 0.35, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.08 }));
  const geo = s.geometry as THREE.BufferGeometry, uv = geo.attributes.uv as THREE.BufferAttribute, pp = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + pp.getX(i) / 0.78, 0.5 + pp.getY(i) / 0.78);
  s.position.set(0, 2.15, 0); s.castShadow = true; s.userData.noInk = true; G.add(s);
  const back = new THREE.Mesh(new THREE.CircleGeometry(0.38, 8, Math.PI / 8), galv); back.rotation.y = Math.PI; back.position.set(0, 2.15, -0.005); G.add(back); return G;
}
/** Snowman: three packed-snow balls (lumpy), coal eyes and buttons, carrot nose, stick arms, knitted scarf. Faces +z. */
export function snowman(seed: number) {
  const G = new THREE.Group(), r = rnd(seed), sn = PM("snow_02", 0.8, { color: "#f4f7fb" }), coal = paint("#141414", 0.9);
  let y = 0; for (const rad of [0.42, 0.31, 0.22]) { const g = new THREE.IcosahedronGeometry(rad, 4), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + (r() - 0.5) * 0.04); if (v.y < -rad * 0.75) v.y = -rad * 0.75; p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals();
    const o = M(g, sn, G); y += rad * 0.82; o.position.y = y; y += rad * 0.78; }
  const hy = y - 0.2; for (const s of [-1, 1]) { const e = M(new THREE.SphereGeometry(0.022, 8, 6), coal, G); e.position.set(s * 0.07, hy + 0.05, 0.19); }
  const nose = M(new THREE.ConeGeometry(0.03, 0.17, 10), paint("#e2701e", 0.6), G); nose.rotation.x = Math.PI / 2; nose.position.set(0, hy, 0.27);
  for (let i = 0; i < 3; i++) { const b = M(new THREE.SphereGeometry(0.025, 8, 6), coal, G); b.position.set(0, 0.95 + i * 0.13, 0.3 - i * 0.03); }
  const scarf = M(new THREE.TorusGeometry(0.2, 0.045, 8, 20), paint("#b3262b", 0.95), G); scarf.rotation.x = Math.PI / 2; scarf.position.y = hy - 0.17;
  const tail = rb(G, 0.08, 0.3, 0.03, paint("#b3262b", 0.95), 0.12, hy - 0.32, 0.17, 0.01); tail.rotation.z = 0.2;
  for (const s of [-1, 1]) { const arm = bareTree(seed + s * 5, 0.9, 0); arm.scale.setScalar(0.9); arm.rotation.z = -s * 1.1; arm.position.set(s * 0.25, 1.15, 0); G.add(arm); }
  return G;
}
/** Concrete birdbath: lathed pedestal and bowl (water frozen in winter). */
export function birdbath(winter: boolean) {
  const G = new THREE.Group(), c = cm("bbath", () => phMat("concrete_floor_02", 0.6, { color: "#c9c4b8" }));
  const prof = [[0.2, 0], [0.2, 0.06], [0.1, 0.1], [0.07, 0.3], [0.06, 0.55], [0.09, 0.68], [0.32, 0.74], [0.34, 0.8], [0.3, 0.8], [0.05, 0.72], [0, 0.72]].map(([x, y]) => new THREE.Vector2(x, y));
  M(new THREE.LatheGeometry(prof, 28), c, G);
  const w = new THREE.Mesh(new THREE.CircleGeometry(0.3, 28), winter ? iceMat() : cm("bbwater", () => new THREE.MeshPhysicalMaterial({ color: "#5a6f78", roughness: 0.02, transparent: true, opacity: 0.8 }))); w.rotation.x = -Math.PI / 2; w.position.y = 0.77; G.add(w);
  if (winter) { const s = M(new THREE.SphereGeometry(0.28, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), PM("snow_02", 0.8), G); s.scale.y = 0.25; s.position.y = 0.775; }
  return G;
}
/** Catenary cable between two points (sag in metres) as a thin tube. */
export function cable(a: THREE.Vector3, b: THREE.Vector3, sag: number, r = 0.012) {
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 4, false);
}
