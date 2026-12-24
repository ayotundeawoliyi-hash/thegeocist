// Shared kit for every set: smooth-shaded Ricks-Clips materials (MeshStandard lit by the sun + the sky's environment map),
// rounded boxes, merged static batches, the ink hull outlines, painted canvas textures (grass, asphalt, road markings,
// kerbs, brick, plaster, bark), painterly trees, rolling hills, and the hidden subscribe sticker / channel sign.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, rng, rep, jit } from "../nato/paint";
export { ctex, rng, rep, jit };
export const LAT = 'Inter, "DejaVu Sans", Arial, sans-serif';
type G = CanvasRenderingContext2D;
export const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];

// ---------------- materials ----------------
const mats = new Map<string, THREE.Material>();
/** cached smooth material: rough painted surface (the default for the whole world) */
export const std = (c: THREE.ColorRepresentation, rough = 0.82, key = "") => {
  const k = "s" + new THREE.Color(c).getHexString() + rough + key; let m = mats.get(k) as THREE.MeshStandardMaterial | undefined;
  if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 }); mats.set(k, m); } return m;
};
/** textured smooth material */
export const stdMap = (map: THREE.Texture, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0, ...extra });
/** glossy car-paint / clearcoat (reflects the sky) */
export const gloss = (c: THREE.ColorRepresentation, rough = 0.2) => {
  const k = "g" + new THREE.Color(c).getHexString() + rough; let m = mats.get(k) as THREE.MeshPhysicalMaterial | undefined;
  if (!m) { m = new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3 }); mats.set(k, m); } return m;
};
export const metal = (c: THREE.ColorRepresentation = "#c9ced6", rough = 0.3) => {
  const k = "m" + new THREE.Color(c).getHexString() + rough; let m = mats.get(k) as THREE.MeshStandardMaterial | undefined;
  if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0.85 }); mats.set(k, m); } return m;
};
/** self-lit (lamps, screens, LEDs): colour above 1 blooms; never outlined */
export const lit = (c: THREE.ColorRepresentation, k = 1.6) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: true }); m.userData.noInk = true; return m; };
export const litMap = (map: THREE.Texture, k = 1.2, transparent = false) => { const m = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k), transparent, alphaTest: transparent ? 0.05 : 0 }); m.userData.noInk = true; return m; };

// ---------------- geometry ----------------
const rbs = new Map<string, THREE.BufferGeometry>();
export const rbox = (w: number, h: number, d: number, r = Math.min(w, h, d) * 0.1) => {
  const k = [w, h, d, r].map((x) => x.toFixed(3)).join("|"); let g = rbs.get(k);
  if (!g) { g = new RoundedBoxGeometry(w, h, d, 2, Math.max(0.0005, Math.min(r, Math.min(w, h, d) / 2 - 1e-4))); rbs.set(k, g); } return g;
};
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, p?: THREE.Object3D) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (p) p.add(o); return o;
};
const asMat = (c: THREE.ColorRepresentation | THREE.Material) => (c instanceof THREE.Material ? c : std(c));
/** rounded box by its centre */
export const B = (p: THREE.Object3D, w: number, h: number, d: number, c: THREE.ColorRepresentation | THREE.Material, x: number, y: number, z: number, r?: number) => mesh(rbox(w, h, d, r), asMat(c), x, y, z, p);
/** rounded box standing on y */
export const Bs = (p: THREE.Object3D, w: number, h: number, d: number, c: THREE.ColorRepresentation | THREE.Material, x: number, y: number, z: number, r?: number) => B(p, w, h, d, c, x, y + h / 2, z, r);
export const cyl = (p: THREE.Object3D, rt: number, rbm: number, h: number, c: THREE.ColorRepresentation | THREE.Material, x: number, y: number, z: number, seg = 16) => mesh(new THREE.CylinderGeometry(rt, rbm, h, seg), asMat(c), x, y, z, p);
/** flat textured panel facing +z (signs, posters, screens); never outlined */
export const panel = (p: THREE.Object3D, w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; o.userData.noInk = true; p.add(o); return o;
};
/** flat ground decal / plane lying on y (road paint, grass patches) */
export const flat = (p: THREE.Object3D, w: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.set(-Math.PI / 2, 0, ry); o.position.set(x, y, z); o.receiveShadow = true; o.userData.noInk = true; p.add(o); return o;
};
/** merge many static pieces per material into one mesh each (keeps draw calls low) */
export class Batch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0, rz = 0, rx = 0, s = 1) {
    if (!m || !g) { console.warn("Batch.add: missing", !m ? "material" : "geometry", new Error().stack?.split("\n")[2]); return; }
    const c = g.clone(); c.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)));
    for (const k of Object.keys(c.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) c.deleteAttribute(k);
    if (!c.attributes.color) { const n = c.attributes.position.count; c.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); }
    const l = this.parts.get(m) ?? []; l.push(c.index ? c.toNonIndexed() : c); this.parts.set(m, l);
  }
  flush(p: THREE.Object3D, ink = true) {
    for (const [m, l] of this.parts) { const g = mergeGeometries(l, false); if (!g) continue; if ((m as THREE.MeshStandardMaterial).vertexColors === false) g.deleteAttribute("color"); const o = mesh(g, m, 0, 0, 0, p); o.userData.noInk = !ink; }
    this.parts.clear();
  }
}

// ---------------- ink hulls (comic outlines on the 3D world) ----------------
const outlineMats = new Map<number, THREE.MeshBasicMaterial>();
export const outlineMat = (k: number) => {
  let m = outlineMats.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: "#141018", side: THREE.BackSide });
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", `vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
        vec3 nv = normalize( normalMatrix * vec3( normal ) ); mvPosition.xyz += nv * ${k.toFixed(5)} * min( -mvPosition.z, 40.0 ); gl_Position = projectionMatrix * mvPosition;`); };
    m.customProgramCacheKey = () => "drvInk" + k; outlineMats.set(k, m); }
  return m;
};
/** add an ink hull to every solid mesh under root (skips planes, transparent, noInk); per-mesh width: mesh.userData.ink */
export const inkAll = (root: THREE.Object3D, k = 0.0032) => {
  const list: THREE.Mesh[] = [];
  root.traverse((o) => { const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || m.userData.outline || m.userData.noInk) return;
    if (Array.isArray(m.material)) { if ((m.material as THREE.Material[]).some((x) => x.transparent || x.userData.noInk)) return; }
    else { const mt = m.material as THREE.Material; if (!mt || mt.transparent || mt.side !== THREE.FrontSide || mt.userData.noInk) return; }
    if (m.geometry instanceof THREE.PlaneGeometry || m.geometry instanceof THREE.CircleGeometry) return; list.push(m); });
  for (const m of list) { const o = new THREE.Mesh(m.geometry, outlineMat(m.userData.ink ?? k)); o.userData.outline = true; o.castShadow = o.receiveShadow = false; m.add(o); }
};

// ---------------- painted textures ----------------
export const fit = (g: G, text: string, x: number, y: number, px: number, boxW: number, fam = LAT, w = "900") => {
  let s = px; g.font = `${w} ${s}px ${fam}`; while (s > 6 && g.measureText(text).width > boxW) { s = Math.floor(s * 0.95); g.font = `${w} ${s}px ${fam}`; } g.fillText(text, x, y); return s;
};
/** lush, saturated lawn (blades + clover + specks) like the reference fields; repeat ~ every 4 m */
export const grassTex = (base = "#5fae2e") => ctex("dg_grass" + base, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.fillStyle = pick(r, ["rgba(40,110,20,.28)", "rgba(150,215,70,.25)", "rgba(70,140,30,.3)"]); g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 70, 14 + r() * 36, r() * 3, 0, 7); g.fill(); }
  g.lineCap = "round";
  for (let i = 0; i < 5200; i++) { const x = r() * 512, y = r() * 512, l = 4 + r() * 9; g.strokeStyle = pick(r, [jit(r, base, 0.25, 6, 0.1), "#3f8a1f", "#8fd04a", "#a6dc5c", "#2f7418"]); g.lineWidth = 1.6 + r();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y - l); g.stroke(); }
  for (let i = 0; i < 22; i++) { g.fillStyle = pick(r, ["#ffffff", "#ffe066", "#ffd0e0"]); g.beginPath(); g.arc(r() * 512, r() * 512, 2.2, 0, 7); g.fill(); }
});
/** dry dirt / red earth / sand */
export const dirtTex = (base = "#b9874e", key = "") => ctex("dg_dirt" + base + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,35,20" : "255,240,210"},${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 30, 3 + r() * 16, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? "rgba(50,30,15,.25)" : "rgba(255,245,225,.25)"; g.fillRect(r() * 512, r() * 512, 1.5 + r() * 2, 1.5 + r() * 2); }
});
/** fine asphalt (aggregate, tar seams, faint tyre tracks) */
export const asphaltTex = (base = "#606168", key = "") => ctex("dg_asph" + base + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.16)" : "rgba(255,255,255,0.09)"; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(20,20,26,${0.04 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 5; i++) { g.strokeStyle = "rgba(15,15,20,0.25)"; g.lineWidth = 1.2; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); }
});
/** a whole road strip texture (u across the road, v along it): asphalt + painted lines.
 *  lines: [uCentre 0..1, widthFrac, colour, dash (0 = solid), gap] ; 1 texture = `len` metres along the road */
export const roadTex = (key: string, lines: [number, number, string, number, number][], base = "#606168", texH = 2048) => ctex("dg_road_" + key, 512, texH, (g, r) => {
  const a = asphaltTex(base).image as HTMLCanvasElement; for (let y = 0; y < texH; y += 512) g.drawImage(a, 0, y);
  for (let i = 0; i < 18; i++) { g.fillStyle = "rgba(20,20,24,0.10)"; g.fillRect(512 * (0.2 + 0.1 * (i % 2)) + (r() - 0.5) * 20, 0, 26 + r() * 10, texH); g.fillRect(512 * (0.7 - 0.1 * (i % 2)) + (r() - 0.5) * 20, 0, 26 + r() * 10, texH); }
  for (const [u, w, col, dash, gap] of lines) { g.fillStyle = col; const x = u * 512 - (w * 512) / 2, ww = Math.max(3, w * 512);
    if (!dash) g.fillRect(x, 0, ww, texH); else for (let y = 0; y < texH; y += dash + gap) g.fillRect(x, y, ww, dash);
    g.fillStyle = "rgba(0,0,0,0.06)"; for (let i = 0; i < 400; i++) g.fillRect(x + r() * ww, r() * texH, 2, 2); }
});
/** poured concrete (barriers, kerbs, piers): mottled grey with form-joint lines every 2 m when tiled 1:1 per metre */
export const concreteTex = (base = "#d6d2c8", key = "") => ctex("dg_conc" + base + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.6 ? "70,65,60" : "255,255,250"},${0.03 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 34, 3 + r() * 20, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 1800; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.1)"; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  g.fillStyle = "rgba(60,55,50,0.35)"; g.fillRect(0, 0, 3, 512); g.fillStyle = "rgba(90,80,70,0.12)"; g.fillRect(0, 470, 512, 42);
});
/** paving slabs / sidewalk */
export const paveTex = (base = "#b8b3aa", tile = 64, key = "") => ctex("dg_pave" + base + tile + key, 512, 512, (g, r) => {
  g.fillStyle = "#8e8a83"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += tile) for (let x = 0; x < 512; x += tile) { g.fillStyle = jit(r, base, 0.06, 3, 0.1); g.fillRect(x + 2, y + 2, tile - 4, tile - 4); }
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(40,35,40,${0.03 + r() * 0.06})`; g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 9, 0, 6.3); g.fill(); }
});
/** brick wall (running bond) with mortar; per-brick colour jitter */
export const brickTex = (base = "#a3543a", mortar = "#d8cbb8", key = "") => ctex("dg_brick" + base + key, 512, 512, (g, r) => {
  g.fillStyle = mortar; g.fillRect(0, 0, 512, 512);
  for (let y = 0, row = 0; y < 512; y += 21, row++) for (let x = row % 2 ? -32 : 0; x < 512; x += 64) { g.fillStyle = jit(r, base, 0.12, 6, 0.15); g.fillRect(x + 2, y + 2, 60, 17); }
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(30,20,20,${0.04 + r() * 0.06})`; g.fillRect(r() * 512, r() * 512, 3 + r() * 10, 2 + r() * 5); }
});
/** plaster / render with soft stains */
export const plasterTex = (base = "#efe6d4", key = "") => ctex("dg_plas" + base + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(${r() < 0.6 ? "60,50,40" : "255,255,255"},${0.03 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 40, 4 + r() * 24, r() * 3, 0, 7); g.fill(); }
});
/** wooden planks */
export const woodTex = (base = "#a8743f", key = "") => ctex("dg_wood" + base + key, 512, 512, (g, r) => {
  for (let y = 0; y < 512; y += 64) { g.fillStyle = jit(r, base, 0.1, 4, 0.1); g.fillRect(0, y, 512, 64); g.fillStyle = "rgba(40,22,10,0.8)"; g.fillRect(0, y, 512, 3);
    for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(60,35,15,${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const yy = y + 6 + r() * 52; g.moveTo(0, yy); g.bezierCurveTo(170, yy + (r() - 0.5) * 8, 340, yy + (r() - 0.5) * 8, 512, yy); g.stroke(); }
    g.fillStyle = "rgba(40,22,10,0.8)"; const xs = r() * 512; g.fillRect(xs, y, 3, 64); }
});
/** hidden subscribe sticker (red button with a white play triangle) */
export const subTex = () => ctex("dg_sub", 256, 96, (g) => {
  g.fillStyle = "#e62117"; g.beginPath(); g.roundRect(4, 4, 248, 88, 18); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(30, 28); g.lineTo(30, 68); g.lineTo(62, 48); g.fill();
  g.textAlign = "left"; g.textBaseline = "middle"; fit(g, "SUBSCRIBE", 76, 50, 36, 166, LAT, "900");
});
/** a subscribe sticker stuck on any surface, facing +z of its parent: 0.5 m wide, centre ~1.6 m up (eye height) where the camera passes */
export const sticker = (p: THREE.Object3D, w = 0.5, x: number, y: number, z: number, ry = 0) => panel(p, w, w * 0.375, new THREE.MeshStandardMaterial({ map: subTex(), roughness: 0.6, transparent: true, alphaTest: 0.1 }), x, y, z, ry);
/** "TheGeocist" channel name painted on a sign / billboard face */
export const channelTex = (bg = "#1d5fbf", fg = "#ffffff", sub = "") => ctex("dg_chan" + bg + fg + sub, 1024, 384, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 384); g.strokeStyle = fg; g.lineWidth = 14; g.strokeRect(20, 20, 984, 344);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "TheGeocist", 512, sub ? 160 : 192, 190, 900, LAT, "900"); if (sub) fit(g, sub, 512, 290, 64, 880, LAT, "800");
});

// ---------------- nature ----------------
function lumpy(r: number, seed: number, detail = 3) {
  let g0: THREE.BufferGeometry = new THREE.IcosahedronGeometry(r, detail); g0.deleteAttribute("normal"); g0.deleteAttribute("uv"); g0 = mergeVertices(g0);
  const g = g0, p = g.attributes.position, v = new THREE.Vector3(), col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    v.multiplyScalar(1 + 0.16 * Math.sin(n.x * 7 + seed) * Math.sin(n.y * 6 + seed * 2) * Math.sin(n.z * 8 + seed * 3));
    if (v.y < -r * 0.35) v.y = -r * 0.35 + (v.y + r * 0.35) * 0.3;
    p.setXYZ(i, v.x, v.y, v.z);
    const t = THREE.MathUtils.clamp((v.y / r + 0.45) / 1.3, 0, 1); col.push(0.5 + 0.5 * t, 0.56 + 0.44 * t, 0.5 + 0.5 * t);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
export { lumpy };
const leafMats = new Map<string, THREE.MeshStandardMaterial>();
const leafMat = (c: string) => { let m = leafMats.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, vertexColors: true }); leafMats.set(c, m); } return m; };
export const TREE_COL: Record<string, string[]> = { broad: ["#3f9a2c", "#55b236", "#2f8424"], oak: ["#2f7d27", "#43952f", "#2a6e22"], gum: ["#8aa86a", "#a4bd80", "#738f57"], cherry: ["#f3a9c9", "#f7c3da", "#e58db5"], pine: ["#1f6b3a", "#2a7d45"], palm: ["#4aa83c", "#3d9133"], banyan: ["#3c8a34", "#4f9c3e"] };
/** painterly tree (broad | oak | gum | cherry | banyan | pine | cypress | palm) at (x, z), scale s; add to a Batch-free group */
export function tree(p: THREE.Object3D, kind: string, x: number, z: number, s = 1, seed = 1, y = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = seed * 1.7; p.add(g);
  const r = rng(seed * 31 + 7), bark = std(kind === "gum" ? "#ddd6c8" : "#6b4c35", 0.95);
  if (["broad", "oak", "gum", "cherry", "banyan"].includes(kind)) {
    const h = kind === "gum" ? 5.5 : kind === "oak" ? 3.4 : 3.0;
    mesh(new THREE.CylinderGeometry(0.13, 0.26, h, 8), bark, 0, h / 2, 0, g);
    for (const a of [0.6, -0.7, 2.2]) { const br = mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.6, 6), bark, Math.sin(a) * 0.45, h - 0.5, Math.cos(a) * 0.3, g); br.rotation.z = -a * 0.6; }
    const cols = TREE_COL[kind], n = kind === "gum" ? 4 : kind === "oak" ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const rr = (kind === "gum" ? 1.0 : kind === "oak" ? 1.55 : 1.35) * (0.7 + r() * 0.5), a = (i / n) * Math.PI * 2 + r();
      const m = mesh(lumpy(rr, i * 3.1 + seed, 6), leafMat(cols[i % cols.length]), Math.cos(a) * 1.0 * (i ? 1 : 0), h + 0.4 + (i ? r() * 1.2 : 1.3), Math.sin(a) * 1.0 * (i ? 1 : 0), g); m.userData.ink = 0.002;
      if (kind === "gum") m.scale.y = 0.6;
    }
  } else if (kind === "pine" || kind === "cypress") {
    const h = kind === "cypress" ? 7 : 6; mesh(new THREE.CylinderGeometry(0.1, 0.18, 1.6, 6), bark, 0, 0.8, 0, g);
    const tiers = kind === "cypress" ? 1 : 4;
    for (let i = 0; i < tiers; i++) { const rr = kind === "cypress" ? 0.9 : 1.6 - i * 0.3, hh = kind === "cypress" ? h : 2.2; mesh(new THREE.ConeGeometry(rr, hh, 10, 3), std(TREE_COL.pine[i % 2], 0.95), 0, kind === "cypress" ? h / 2 + 0.8 : 1.8 + i * 1.15, 0, g); }
  } else if (kind === "palm") {
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(Math.sin((i / 10) * 1.2) * 1.2, i * 0.7, 0));
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.17, 8), std("#8b6b4a", 0.95), 0, 0, 0, g);
    const top = pts[pts.length - 1];
    for (let k = 0; k < 9; k++) { const fr = new THREE.Group(); fr.position.copy(top); fr.rotation.y = (k / 9) * Math.PI * 2; g.add(fr);
      const fp: THREE.Vector3[] = []; for (let i = 0; i <= 8; i++) fp.push(new THREE.Vector3(i * 0.36, Math.sin((i / 8) * Math.PI * 0.8) * 0.7 - i * i * 0.026, 0));
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fp), 16, 0.05, 4), std("#3f7a33"), 0, 0, 0, fr);
      for (let i = 1; i < 8; i++) for (const sg of [-1, 1]) { const bl = new THREE.Mesh(new THREE.PlaneGeometry(0.75 - i * 0.05, 0.14), new THREE.MeshStandardMaterial({ color: TREE_COL.palm[i % 2], side: THREE.DoubleSide, roughness: 0.9 }));
        bl.position.copy(fp[i]).add(new THREE.Vector3(0, -0.05, sg * 0.32)); bl.rotation.set(sg * 0.6, Math.PI / 2, 0); bl.castShadow = true; bl.userData.noInk = true; fr.add(bl); } }
    for (let k = 0; k < 3; k++) mesh(new THREE.SphereGeometry(0.16, 10, 8), std("#5c4a2a"), top.x + Math.cos(k * 2) * 0.18, top.y - 0.2, Math.sin(k * 2) * 0.18, g);
  }
  return g;
}
/** a soft round bush */
export const bush = (p: THREE.Object3D, x: number, z: number, s = 1, col = "#3f9a2c", seed = 3) => { const m = mesh(lumpy(0.7, seed, 6), leafMat(col), x, 0.35 * s, z, p); m.scale.set(s * 1.2, s * 0.75, s); m.userData.ink = 0.002; return m; };
/** rings of soft rolling hills on the horizon: 3 layers in 2-3 greens (near = deeper green, far = paler), fogged into the sky */
export function hills(p: THREE.Object3D, o: { r?: number; h?: number; cols?: string[]; col?: string; n?: number; seed?: number; arc?: [number, number] } = {}) {
  const R0 = o.r ?? 260, H = o.h ?? 40, n = o.n ?? 16, r = rng(o.seed ?? 5), [a0, a1] = o.arc ?? [0, Math.PI * 2];
  const cols = o.cols ?? (o.col ? [o.col, jit(r, o.col, 0.12, 4, 0.1), jit(r, o.col, 0.22, 6, 0.2)] : ["#4f9a3a", "#6aad4c", "#8cbf6c"]);
  const geo = new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  cols.forEach((c, L) => { const m = std(c, 0.95), R = R0 * (1 + L * 0.38), HH = H * (1 + L * 0.25);
    for (let i = 0; i < n; i++) { const a = a0 + ((i + r() * 0.6 + L * 0.37) / n) * (a1 - a0), rr = R * (0.88 + r() * 0.24), w = R * (0.3 + r() * 0.28), h = HH * (0.45 + r() * 0.75);
      const s = mesh(geo, m, Math.sin(a) * rr, -h * 0.05, -Math.cos(a) * rr, p); s.scale.set(w, h, w * 0.6); s.rotation.y = -a; s.castShadow = false; s.userData.noInk = true; } });
}
