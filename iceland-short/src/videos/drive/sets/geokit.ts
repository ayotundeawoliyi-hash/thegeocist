// THE GEOCIST KIT: reusable stylised materials, lighting presets and quality helpers. Rules and examples: iceland-short/GEOKIT.md
//   needKit([...kinds])            at module load          kit("brick", "#b5654a")   a material: our palette colour, real surface relief
//   mood(root, PRESETS.nightLake)  every frame             bake(group)               merge a finished building into a few draw calls
import { RIGU } from "../rig";
import * as THREE from "three";
import { staticFile } from "remotion";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
/** tex: scanned relief (Poly Haven, CC0); tile: metres per repeat; amt: how strongly the relief tones the palette colour;
 *  keep: how much of the scan's own colour survives; dir: grain = along the longest side, up = courses stay level, slope = runs down a roof */
type Kind = { tex: string; tile: number; rough: number; amt: number; keep: number; n: number; dir: "grain" | "up" | "slope"; metal?: number; /** how much smoother the worn, raised parts are (light rig only) */ gloss?: number };
export const KINDS = {
  brick: { tex: "red_brick_03", tile: 2.3, rough: 0.9, amt: 0.85, keep: 0.35, n: 1, dir: "up", gloss: 0.06 }, plaster: { tex: "plastered_wall", tile: 2.4, rough: 0.95, amt: 1, keep: 0, n: 1.2, dir: "up", gloss: 0 },
  stone: { tex: "sandstone_blocks_08", tile: 2.6, rough: 0.92, amt: 1, keep: 0.2, n: 1.3, dir: "up", gloss: 0.16 }, rubble: { tex: "stacked_stone_wall", tile: 2.2, rough: 0.95, amt: 0.6, keep: 0.25, n: 1, dir: "up", gloss: 0.05 },
  cobble: { tex: "cobblestone_floor_08", tile: 2.1, rough: 0.78, amt: 0.9, keep: 0.3, n: 1.2, dir: "up", gloss: 0.42 }, tile: { tex: "clay_roof_tiles_02", tile: 3.2, rough: 0.85, amt: 0.6, keep: 0.25, n: 1, dir: "slope", gloss: 0.2 }, slate: { tex: "roof_slates_02", tile: 2.4, rough: 0.85, amt: 0.7, keep: 0.1, n: 1, dir: "slope", gloss: 0.3 },
  wood: { tex: "oak_veneer_01", tile: 1.1, rough: 0.62, amt: 1, keep: 0.3, n: 0.9, dir: "grain", gloss: 0.3 }, planks: { tex: "wood_planks_grey", tile: 1.7, rough: 0.85, amt: 0.85, keep: 0.1, n: 1.1, dir: "grain", gloss: 0.12 },
  rust: { tex: "rusty_metal_02", tile: 2.0, rough: 0.8, amt: 0.6, keep: 0.6, n: 0.6, dir: "up", gloss: 0.25, metal: 0.25 }, fabric: { tex: "velour_velvet", tile: 0.7, rough: 1, amt: 1, keep: 0, n: 1.4, dir: "up", gloss: 0 }, leather: { tex: "fabric_leather_02", tile: 0.9, rough: 0.6, amt: 0.8, keep: 0.1, n: 1, dir: "up", gloss: 0.2 },
} satisfies Record<string, Kind>;
export type KindName = keyof typeof KINDS;
const TX = new Map<string, { d: THREE.Texture; n: THREE.Texture; avg: number }>(), asked = new Set<string>();
export const needKit = (ks: KindName[]) => ks.forEach((k) => { const n = KINDS[k].tex; if (asked.has(n)) return; asked.add(n); const L = (s: string) => new THREE.TextureLoader().loadAsync(staticFile(`winter/ph/${n}_${s}.jpg`)).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; });
  PRE.push(Promise.all([L("diff"), L("nor_gl")]).then(([d, nr]) => { d.colorSpace = THREE.SRGBColorSpace; const c = document.createElement("canvas"); c.width = c.height = 16; const g = c.getContext("2d")!; g.drawImage(d.image as HTMLImageElement, 0, 0, 16, 16); const p = g.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < p.length; i += 4) s += 0.2126 * (p[i] / 255) ** 2.2 + 0.7152 * (p[i + 1] / 255) ** 2.2 + 0.0722 * (p[i + 2] / 255) ** 2.2; TX.set(n, { d, n: nr, avg: Math.max(0.02, s / 256) }); })); });

/** age: plaster that has come off in patches down to the brick, with cracks round them; paint chipped off planks; road dirt creeping up walls. World-size, so it never tiles */
const AGE = { plaster: `
 { float pn = gn(vGp*vec3(0.62,0.8,0.62)+vec3(7.3,2.1,5.7))*0.8 + gn(vGp*3.4)*0.2; float off = smoothstep(0.63,0.645,pn); float lip = smoothstep(0.6,0.63,pn)*(1.0-off);
   float u = vGp.x+vGp.z, row = floor(vGp.y/0.095); vec2 b = vec2(fract(u/0.27+0.5*mod(row,2.0)), fract(vGp.y/0.095)); float mort = 1.0-smoothstep(0.03,0.07,b.x)*smoothstep(0.93,0.89,b.x)*smoothstep(0.08,0.18,b.y); float id = gh(vec3(floor(u/0.27+0.5*mod(row,2.0)),row,3.0));
   vec3 brick = mix(mix(vec3(0.36,0.12,0.07),vec3(0.5,0.21,0.12),id), vec3(0.44,0.36,0.29), mort); float cr = 1.0-smoothstep(0.0,0.011,abs(gn(vGp*1.7+11.0)-0.5)); cr *= smoothstep(0.42,0.6,pn)*(1.0-off);
   diffuseColor.rgb = mix(diffuseColor.rgb*(1.0-0.5*lip-0.45*cr), brick*(0.8+0.4*gTone), off); }`,
  planks: `
 { float ch = gn(vGp*vec3(5.0,9.0,5.0))*0.5+gn(vGp*vec3(1.3,1.6,1.3)+3.0)*0.5; float c1 = smoothstep(0.66,0.69,ch); diffuseColor.rgb = mix(diffuseColor.rgb*(1.0-0.3*smoothstep(0.62,0.66,ch)*(1.0-c1)), vec3(0.25,0.165,0.1)*(0.7+0.6*gTone), c1*0.85); }`,
  low: `
 { float gr = smoothstep(1.0,0.0,vGp.y)*step(-0.05,vGp.y)*(0.25+0.35*gTone); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(0.66,0.61,0.56), gr); }` };
const NOISE = "float gh(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float gn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z); }";
/** hand-made surface: soft uneven tone, faint wear, roughness that varies. Turns flat plastic colour into painted material */
export function surface(m: THREE.MeshStandardMaterial, k0?: Kind, avg = 1) {
  const k = k0 as Kind | undefined;
  m.onBeforeCompile = (s) => { s.uniforms.gRig = RIGU.gloss; s.uniforms.gSpec = { value: k ? k.gloss ?? 0 : 0.14 }; s.uniforms.gAvg = { value: avg }; s.uniforms.gAmt = { value: k?.amt ?? 0 }; s.uniforms.gKeep = { value: k?.keep ?? 0 };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGp;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vGp = position;\n#ifdef USE_INSTANCING\n vGp += instanceMatrix[3].xyz;\n#endif");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vGp; uniform float gAvg, gAmt, gKeep, gRig, gSpec; float gTone; float gCav = 1.0; ${NOISE}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n gTone = gn(vGp*1.9)*0.55 + gn(vGp*6.3+4.0)*0.3 + gn(vGp*19.0)*0.15;\n${k ? "vec3 gt = sampledDiffuseColor.rgb / gAvg; float gl = dot(gt, vec3(0.2126,0.7152,0.0722)); diffuseColor.rgb = diffuse * mix(vec3(1.0), clamp(mix(vec3(gl), gt, gKeep), 0.3, 1.9), gAmt); gCav = clamp(gl, 0.0, 1.3);" : ""}\n diffuseColor.rgb *= 0.86 + 0.28 * gTone; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.02, 1.0, 0.98), gTone);${k === KINDS.plaster ? AGE.plaster : k === KINDS.planks ? AGE.planks : ""}${k === KINDS.plaster || k === KINDS.brick || k === KINDS.stone || k === KINDS.planks ? AGE.low : ""}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + (0.5 - gTone) * 0.3, 0.12, 1.0); { float hiR = smoothstep(0.55, 1.15, gCav) * (0.45 + 0.75 * gTone); roughnessFactor = mix(roughnessFactor, clamp(roughnessFactor - gSpec * hiR, 0.16, 1.0), gRig); }")
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\n { float cv = mix(1.0, smoothstep(0.1, 0.9, gCav), 0.55 * gRig); reflectedLight.indirectDiffuse *= cv; reflectedLight.indirectSpecular *= cv; reflectedLight.directSpecular *= cv; }"); };
  m.customProgramCacheKey = () => "geo" + (k ? (k === KINDS.plaster ? "p" : k === KINDS.planks ? "w" : k === KINDS.brick || k === KINDS.stone ? "b" : 1) : 0); return m;
}
const MC = new Map<string, THREE.MeshStandardMaterial>();
export function kit(kind: KindName, color: string, o: THREE.MeshStandardMaterialParameters = {}) {
  const key = kind + color + JSON.stringify(o), hit = MC.get(key); if (hit) return hit; const k = KINDS[kind] as Kind, t = TX.get(k.tex); const m = new THREE.MeshStandardMaterial({ color, roughness: k.rough, metalness: k.metal ?? 0, map: t?.d, normalMap: t?.n, normalScale: new THREE.Vector2(k.n, k.n), ...o });
  m.userData.noInk = true; m.userData.kit = k; if (t) surface(m, k, t.avg); MC.set(key, m); return m;
}
/** metric box-projected UVs, so bricks are brick-sized and grain follows the plank on every part */
export function kitUV(g: THREE.BufferGeometry, k: Kind) {
  if (g.userData.kuv) return; g.userData.kuv = true; g.computeBoundingBox(); const b = g.boundingBox!, sz = b.getSize(new THREE.Vector3()).toArray(), uv = g.attributes.uv as THREE.BufferAttribute | undefined, p = g.attributes.position, n = g.attributes.normal; if (!uv || !n) return;
  if (/Cylinder|Lathe|Cone|Sphere|Capsule/.test(g.type)) { const u = Math.max(1, Math.round((Math.PI * Math.max(sz[0], sz[2])) / k.tile)), v = sz[1] / k.tile; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); return; } if (/Torus|Tube|Circle/.test(g.type)) return;
  const L = k.dir === "grain" ? sz.indexOf(Math.max(...sz)) : k.dir === "slope" ? 0 : 1, off = (sz[0] * 3.7 + sz[1] * 1.3 + sz[2] * 7.1) % 1; for (let i = 0; i < uv.count; i++) { const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], d = a.indexOf(Math.max(...a)), q = [p.getX(i), p.getY(i), p.getZ(i)], v = L !== d ? L : d === 2 ? 1 : 2, u = 3 - d - v; uv.setXY(i, q[u] / k.tile + off, q[v] / k.tile + off * 2); }
}
/** merge everything under a finished, unmoving group by material (skips anything flagged userData.live) */
export function bake(G: THREE.Group) {
  G.updateMatrixWorld(true); const inv = G.matrixWorld.clone().invert(), by = new Map<THREE.Material, { g: THREE.BufferGeometry[]; o: THREE.Mesh[] }>();
  G.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || m.userData.live || !m.geometry.attributes.uv || !m.geometry.attributes.normal) return; const e = by.get(m.material) ?? { g: [], o: [] }; const s = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), g = new THREE.BufferGeometry(); for (const k of ["position", "normal", "uv"]) g.setAttribute(k, s.attributes[k]); g.applyMatrix4(inv.clone().multiply(m.matrixWorld)); e.g.push(g); e.o.push(m); by.set(m.material, e); });
  by.forEach(({ g, o }, mat) => { if (g.length < 2) return; const r = mergeGeometries(g); if (!r) return; const m = new THREE.Mesh(r, mat); m.castShadow = o.some((x) => x.castShadow); m.receiveShadow = o.some((x) => x.receiveShadow); m.renderOrder = o[0].renderOrder; m.userData.noInk = true; o.forEach((x) => x.removeFromParent()); G.add(m); }); return G;
}
/** Lighting presets. Night is a neutral slate key with a warm bounce; colour comes from lamps in the scene, not from the fill. */
export type Mood = { sky: string; ground: string; hemi: number; key: string; keyI: number; fog: string; fn: number; ff: number; env: number };
export const PRESETS: Record<"nightLake" | "nightStreet" | "nightRoad" | "dawnRoad" | "lamplitCellar" | "warmBar" | "underwater", Mood> = {
  nightLake: { sky: "#a4b2c8", ground: "#7c6a58", hemi: 1.6, key: "#dce6f4", keyI: 1.5, fog: "#3a465c", fn: 26, ff: 230, env: 0.5 },
  nightStreet: { sky: "#aab4c4", ground: "#8a7058", hemi: 1.5, key: "#dce4f0", keyI: 1.2, fog: "#3c4658", fn: 20, ff: 110, env: 0.5 },
  nightRoad: { sky: "#b4bcc6", ground: "#94806a", hemi: 2.0, key: "#dce6f2", keyI: 1.4, fog: "#3a4658", fn: 20, ff: 130, env: 0.5 },
  dawnRoad: { sky: "#d8c8c0", ground: "#a88a70", hemi: 3.6, key: "#ffd09a", keyI: 3.4, fog: "#c09a86", fn: 50, ff: 330, env: 0.6 },
  lamplitCellar: { sky: "#d8d0c4", ground: "#a08a72", hemi: 1.9, key: "#ffe2bc", keyI: 0.6, fog: "#3a342e", fn: 10, ff: 34, env: 0.5 },
  warmBar: { sky: "#dcd0c0", ground: "#94745a", hemi: 1.5, key: "#ffe2bc", keyI: 0.8, fog: "#3a302a", fn: 16, ff: 44, env: 0.5 },
  underwater: { sky: "#a8c4cc", ground: "#4a6664", hemi: 1.7, key: "#d8ecf0", keyI: 1.4, fog: "#1c4a5c", fn: 9, ff: 32, env: 0.5 },
};
