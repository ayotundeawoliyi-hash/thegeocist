// Shared helpers for the Apple/Ireland short: cached canvas textures, glossy toy materials, the apple logo outline
// (one path drawn into canvases and extruded in 3D), euro coins, flags and the hidden channel signs.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ctex, rng } from "../nato/paint";
import { txt } from "../nato/art2010";
export { ctex, rng, txt };

export const TAU = Math.PI * 2;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type G = CanvasRenderingContext2D;

// ---------------- materials: soft plastic toys ----------------
const mats = new Map<string, THREE.Material>();
/** cached glossy-plastic standard material (rough 0.55 = the toy look; lower = shinier) */
export const mat = (c: THREE.ColorRepresentation, rough = 0.55, metal = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}, key = "") => {
  const k = `${new THREE.Color(c).getHexString()}|${rough}|${metal}|${key}`;
  let m = mats.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...extra }); mats.set(k, m); }
  return m as THREE.MeshStandardMaterial;
};
export const tmat = (map: THREE.Texture, rough = 0.6, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ map, roughness: rough, ...extra });
export const glow = (c: THREE.ColorRepresentation, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: true });
export const GOLD = () => mat("#f2bd3a", 0.28, 0.75);

const rb = new Map<string, THREE.BufferGeometry>();
/** rounded box (cached by size) */
export const rbox = (w: number, h: number, d: number, r = Math.min(w, h, d) * 0.12) => {
  const k = [w, h, d, r].map((x) => x.toFixed(3)).join("|");
  let g = rb.get(k);
  if (!g) { g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, Math.min(w, h, d) / 2 - 1e-4)); rb.set(k, g); }
  return g;
};
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o;
};
export const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, r?: number) => mesh(rbox(w, h, d, r), m, x, y, z, p);

// ---------------- the apple logo ----------------
type PathLike = { moveTo(x: number, y: number): unknown; bezierCurveTo(a: number, b: number, c: number, d: number, e: number, f: number): unknown };
/** apple body with the bite on the right, in a unit box centred at 0 (y up), about 0.9 wide x 1.0 tall */
export const appleBody = (p: PathLike) => {
  p.moveTo(0, 0.3);
  p.bezierCurveTo(-0.12, 0.39, -0.3, 0.43, -0.41, 0.33);
  p.bezierCurveTo(-0.55, 0.22, -0.56, -0.04, -0.44, -0.22);
  p.bezierCurveTo(-0.35, -0.38, -0.27, -0.5, -0.17, -0.5);
  p.bezierCurveTo(-0.08, -0.5, -0.06, -0.45, 0, -0.45);
  p.bezierCurveTo(0.06, -0.45, 0.08, -0.5, 0.17, -0.5);
  p.bezierCurveTo(0.27, -0.5, 0.37, -0.34, 0.44, -0.17);
  p.bezierCurveTo(0.27, -0.1, 0.25, 0.17, 0.39, 0.25);
  p.bezierCurveTo(0.3, 0.38, 0.13, 0.39, 0, 0.3);
};
export const appleLeaf = (p: PathLike) => {
  p.moveTo(0.0, 0.36);
  p.bezierCurveTo(-0.01, 0.5, 0.1, 0.6, 0.21, 0.61);
  p.bezierCurveTo(0.22, 0.49, 0.12, 0.38, 0.0, 0.36);
};
/** draw the logo into a canvas at (cx, cy), size s px (height of the body) */
export const drawApple = (g: G, cx: number, cy: number, s: number, fill: string | CanvasGradient) => {
  g.save(); g.translate(cx, cy); g.scale(s, -s); g.fillStyle = fill;
  g.beginPath(); appleBody(g); g.closePath(); g.fill();
  g.beginPath(); appleLeaf(g); g.closePath(); g.fill();
  g.restore();
};
let appleGeo: THREE.BufferGeometry | null = null;
/** extruded 3D apple logo, about 1 unit tall, facing +z, centred */
export const appleMesh = (m: THREE.Material, depth = 0.12) => {
  if (!appleGeo) {
    const a = new THREE.Shape(); appleBody(a);
    const l = new THREE.Shape(); appleLeaf(l);
    const set = { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3, curveSegments: 24 };
    appleGeo = new THREE.ExtrudeGeometry([a, l], set); appleGeo.translate(0, -0.03, -depth / 2);
  }
  const o = new THREE.Mesh(appleGeo, m); o.castShadow = true; return o;
};

// ---------------- signs + flags ----------------
/** the hidden channel sign: dark plaque, red play button, TheGeocist, SUBSCRIBE */
export const geoSign = () => ctex("ap_geoSign", 1024, 320, (g) => {
  g.fillStyle = "#f6f3ea"; g.fillRect(0, 0, 1024, 320); g.strokeStyle = "#2b2b33"; g.lineWidth = 14; g.strokeRect(7, 7, 1010, 306);
  g.fillStyle = "#e1261c"; g.beginPath(); g.roundRect(60, 80, 190, 140, 40); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(130, 112); g.lineTo(130, 188); g.lineTo(192, 150); g.closePath(); g.fill();
  txt(g, "TheGeocist", 620, 128, 104, "#1d1d24", { w: 900 });
  g.fillStyle = "#e1261c"; g.beginPath(); g.roundRect(430, 196, 380, 78, 14); g.fill(); txt(g, "SUBSCRIBE", 620, 236, 50, "#ffffff", { w: 900, spacing: 4 });
});
/** a sign plate with text (shop fronts, desk plates) */
export const plate = (key: string, s: string, bg: string, fg: string, w = 512, h = 128, px = 70) => ctex("ap_pl_" + key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
  txt(g, s, w / 2, h / 2 + 3, px, fg, { w: 900, spacing: 2 });
});
export const irishFlag = () => ctex("ap_ie", 300, 150, (g) => { g.fillStyle = "#169b62"; g.fillRect(0, 0, 100, 150); g.fillStyle = "#ffffff"; g.fillRect(100, 0, 100, 150); g.fillStyle = "#ff883e"; g.fillRect(200, 0, 100, 150); });
export const euFlag = () => ctex("ap_eu", 300, 200, (g) => {
  g.fillStyle = "#003399"; g.fillRect(0, 0, 300, 200);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; star(g, 150 + 62 * Math.cos(a), 100 + 62 * Math.sin(a), 11, "#ffcc00"); }
});
export const star = (g: G, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r; g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); }
  g.closePath(); g.fill();
};
/** a flag on a pole; returns the cloth for waving */
export const flagPole = (p: THREE.Object3D, tex: THREE.Texture, x: number, z: number, h = 6, w = 1.8) => {
  const pole = mesh(new THREE.CylinderGeometry(0.05, 0.06, h, 10), mat("#e8e8ec", 0.3, 0.6), x, h / 2, z, p);
  const ball = mesh(new THREE.SphereGeometry(0.1, 12, 8), GOLD(), x, h + 0.06, z, p);
  const geo = new THREE.PlaneGeometry(w, w / 2, 16, 4).translate(w / 2, 0, 0);
  const cloth = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }), x + 0.05, h - w / 4 - 0.1, z, p);
  void pole; void ball;
  return cloth;
};
const flagBase = new WeakMap<THREE.BufferGeometry, Float32Array>();
export const waveFlag = (cloth: THREE.Mesh, t: number, amp = 0.12) => {
  const g = cloth.geometry as THREE.BufferGeometry, pos = g.attributes.position as THREE.BufferAttribute;
  let base = flagBase.get(g); if (!base) { base = new Float32Array(pos.array as Float32Array); flagBase.set(g, base); }
  for (let i = 0; i < pos.count; i++) { const x = base[i * 3]; pos.setZ(i, amp * x * Math.sin(t * 5 - x * 3)); }
  pos.needsUpdate = true; g.computeVertexNormals();
};

// ---------------- money ----------------
export const euroFace = () => ctex("ap_euroFace", 256, 256, (g) => {
  const gr = g.createRadialGradient(110, 100, 10, 128, 128, 128); gr.addColorStop(0, "#ffe38a"); gr.addColorStop(1, "#e0a526");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#b9831a"; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 108, 0, TAU); g.stroke();
  txt(g, "€", 128, 136, 150, "#c58d1c", { w: 900 }); txt(g, "€", 124, 130, 150, "#fff1b8", { w: 900 });
});
let coinG: THREE.CylinderGeometry | null = null;
export const coinGeo = () => (coinG ??= new THREE.CylinderGeometry(0.32, 0.32, 0.07, 28));
export const coinMats = () => [GOLD(), tmat(euroFace(), 0.3, { metalness: 0.6 }), tmat(euroFace(), 0.3, { metalness: 0.6 })];
export const noteTex = (v: string) => ctex("ap_note" + v, 512, 256, (g) => {
  g.fillStyle = v === "50" ? "#f0a35a" : "#7cc28c"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.arc(380, 128, 80, 0, TAU); g.fill();
  g.strokeStyle = "rgba(0,0,0,0.2)"; g.lineWidth = 8; g.strokeRect(14, 14, 484, 228);
  txt(g, "€" + v, 150, 128, 120, "#ffffff", { w: 900, ol: 10, olc: "rgba(0,0,0,0.25)" });
  euroStars(g, 380, 128, 54);
});
const euroStars = (g: G, x: number, y: number, r: number) => { for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; star(g, x + r * Math.cos(a), y + r * Math.sin(a), 8, "#ffe066"); } };
/** a money sack with a euro sign, base at y = 0, about 1.2 tall */
let sackG: THREE.LatheGeometry | null = null;
export const sack = (p: THREE.Object3D, s = 1, label = "€") => {
  const g = new THREE.Group(); p.add(g); g.scale.setScalar(s); g.rotation.y = -Math.PI / 2;
  sackG ??= (() => { const pts = [[0, 0], [0.42, 0.03], [0.56, 0.25], [0.55, 0.55], [0.4, 0.82], [0.17, 0.95], [0.12, 1.0], [0.0, 1.0]].map(([r, y]) => new THREE.Vector2(r, y));
    const ge = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(24), 28); ge.computeVertexNormals(); return ge; })();
  const tex = ctex("ap_sack" + label, 512, 256, (gg, r) => { gg.fillStyle = "#c9a06a"; gg.fillRect(0, 0, 512, 256); for (let i = 0; i < 400; i++) { gg.fillStyle = `rgba(90,60,30,${r() * 0.12})`; gg.fillRect(r() * 512, r() * 256, 3, 3); } txt(gg, label, 128, 150, label.length > 2 ? 58 : 120, "#2f6b3c", { w: 900 }); });
  tex.wrapS = THREE.RepeatWrapping;
  mesh(sackG, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), 0, 0, 0, g);
  mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 20).rotateX(Math.PI / 2), mat("#7a5a34", 0.8), 0, 0.92, 0, g);
  const tuft = mesh(new THREE.ConeGeometry(0.2, 0.25, 12), mat("#c9a06a", 0.9), 0, 1.1, 0, g); tuft.rotation.x = Math.PI;
  return g;
};

// ---------------- ink outlines on the sets (inverted hull, constant screen width) ----------------
const outlineMats = new Map<number, THREE.MeshBasicMaterial>();
export const outlineMat = (k: number) => {
  let m = outlineMats.get(k);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: "#1a1820", side: THREE.BackSide });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", `vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
        vec3 nv = normalize( normalMatrix * vec3( normal ) );
        mvPosition.xyz += nv * ${k.toFixed(5)} * ( -mvPosition.z );
        gl_Position = projectionMatrix * mvPosition;`);
    };
    m.customProgramCacheKey = () => "apInk" + k;
    outlineMats.set(k, m);
  }
  return m;
};
/** give every solid, opaque, closed mesh under root a dark outline (skips planes, glass, screens, sky, clouds, instanced) */
export const inkAll = (root: THREE.Object3D, k = 0.0034) => {
  const list: THREE.Mesh[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || m.userData.outline || m.userData.noInk) return;
    const mt = m.material as THREE.Material;
    if (Array.isArray(m.material)) { if ((m.material as THREE.Material[]).some((x) => x.transparent || x.side !== THREE.FrontSide)) return; }
    else if (!mt || mt.transparent || mt.side !== THREE.FrontSide || (mt as THREE.MeshBasicMaterial).isMeshBasicMaterial || mt.userData.noInk) return;
    if (m.geometry instanceof THREE.PlaneGeometry || m.geometry instanceof THREE.CircleGeometry) return;
    list.push(m);
  });
  for (const m of list) { const o = new THREE.Mesh(m.geometry, outlineMat(k)); o.userData.outline = true; o.castShadow = o.receiveShadow = false; m.add(o); }
};
