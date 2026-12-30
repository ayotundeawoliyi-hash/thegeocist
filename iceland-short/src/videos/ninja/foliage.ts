// THE NINJA SHORT · foliage built the way Rick's trees are: not blobs but thousands of small leaf clusters.
// A trunk is a bent tube with painted bark; branches fork off it; every branch tip carries a pad of instanced
// alpha-cut tuft cards (pine needles or broad leaves) with per-card colour variation, so light breaks up across it.
// Grass is instanced clumps of thin blade cards. Cut-out cards are flagged userData.cutout (kept out of the AO pass).
import * as THREE from "three";
import { rng } from "../barings/real";
import * as P from "./paint";

type R = () => number;
const tuftTex = (kind: "pine" | "leaf") => P.paint("tuft_" + kind, 256, 256, (g, w, h, r) => {
  g.clearRect(0, 0, w, h);
  if (kind === "pine") {   // fans of needles from a few twigs
    for (let k = 0; k < 7; k++) { const cx = w * (0.25 + r() * 0.5), cy = h * (0.3 + r() * 0.45), a0 = r() * 6.3;
      for (let i = 0; i < 46; i++) { const a = a0 + (r() - 0.5) * 2.6, L = 30 + r() * 46, sh = 0.55 + r() * 0.45;
        g.strokeStyle = `rgb(${Math.round(255 * sh)},${Math.round(255 * sh)},${Math.round(255 * sh)})`; g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L * 0.75); g.stroke(); } }
  } else {                 // overlapping pointed leaves, lighter on top
    for (let i = 0; i < 60; i++) { const x = w * (0.15 + r() * 0.7), y = h * (0.15 + r() * 0.7), a = r() * 6.3, L = 22 + r() * 18, sh = 0.5 + 0.5 * (1 - y / h) * r() + 0.2;
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${Math.round(255 * Math.min(1, sh))},${Math.round(255 * Math.min(1, sh))},${Math.round(255 * Math.min(1, sh))})`;
      g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -L * 0.45, L, 0); g.quadraticCurveTo(0, L * 0.45, -L, 0); g.fill();
      g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); g.restore(); }
  }
}, kind === "pine" ? 41 : 42);

const barkTex = () => P.paint("bark", 256, 512, (g, w, h, r) => {
  g.fillStyle = "#6a4a36"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, L = 20 + r() * 70; g.strokeStyle = r() < 0.5 ? "rgba(30,18,12,0.55)" : "rgba(170,130,96,0.35)"; g.lineWidth = 2 + r() * 5;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + (r() - 0.5) * 12, y + L * 0.3, x + (r() - 0.5) * 12, y + L * 0.7, x + (r() - 0.5) * 8, y + L); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(40,26,18,0.5)"; g.fillRect(r() * w, r() * h, 6 + r() * 26, 3 + r() * 4); }   // plates of pine bark
}, 43);

function tube(pts: THREE.Vector3[], r0: number, r1: number, mat: THREE.Material) {
  const c = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(c, 16, 1, 9, false);
  const pos = geo.attributes.position as THREE.BufferAttribute, n = pos.count, seg = 17, rad = 10;
  for (let i = 0; i < seg; i++) { const u = i / 16, p = c.getPointAt(u), rr = r0 + (r1 - r0) * u;   // taper the tube
    for (let j = 0; j < rad; j++) { const k = i * rad + j; if (k >= n) break; const v = new THREE.Vector3().fromBufferAttribute(pos, k).sub(p).multiplyScalar(rr).add(p); pos.setXYZ(k, v.x, v.y, v.z); } }
  geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m;
}

/** a pad of tufts: an ellipsoid (centre, radii) filled with n cards facing mostly up/out */
function pad(G: THREE.Object3D, mat: THREE.Material, c: THREE.Vector3, rx: number, ry: number, rz: number, n: number, r: R, cols: THREE.Color[], size: number) {
  const geo = new THREE.PlaneGeometry(size, size), im = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) { let x, y, z; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1);
    e.set(-Math.PI / 2 + (r() - 0.5) * 1.6, r() * 6.3, (r() - 0.5) * 1.2); q.setFromEuler(e); const s = 0.7 + r() * 0.6;
    m.compose(new THREE.Vector3(c.x + x * rx, c.y + y * ry, c.z + z * rz), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m);
    const shade = 0.75 + 0.35 * (y + 1) / 2 + (r() - 0.5) * 0.15; im.setColorAt(i, cols[Math.floor(r() * cols.length)].clone().multiplyScalar(shade)); }
  im.castShadow = true; im.receiveShadow = true; im.userData.cutout = true; im.userData.noPaint = true; G.add(im); return im;
}

/** a Japanese black pine: a leaning, bending trunk, a few long arms reaching out sideways, flat cloud-pads of needles */
export function pineTree(G: THREE.Object3D, x: number, z: number, h: number, seed: number, o: { night?: boolean; lean?: number; reach?: number } = {}) {
  const r = rng(seed), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r() * 6.3; G.add(g);
  const bark = new THREE.MeshStandardMaterial({ map: barkTex(), roughness: 1 });
  const needle = new THREE.MeshStandardMaterial({ map: tuftTex("pine"), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95, color: "#ffffff" });
  const cols = (o.night ? ["#2c5a4c", "#244a40", "#3a6a52"] : ["#3f7a3e", "#2f6634", "#58904a", "#4a8240"]).map((c) => new THREE.Color(c));
  const lean = o.lean ?? (r() - 0.5) * 0.6, top = new THREE.Vector3(lean * h * 0.35, h, (r() - 0.5) * 0.6);
  const trunk = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * h * 0.05 + (r() - 0.5) * 0.3, h * 0.35, (r() - 0.5) * 0.3), new THREE.Vector3(lean * h * 0.25 - (r() - 0.5) * 0.4, h * 0.7, (r() - 0.5) * 0.3), top];
  g.add(tube(trunk, h * 0.045, h * 0.018, bark));
  const curve = new THREE.CatmullRomCurve3(trunk), reach = o.reach ?? 1;
  const tiers = 5;
  for (let k = 0; k < tiers; k++) { const u = 0.45 + (k / tiers) * 0.55, p = curve.getPointAt(Math.min(0.98, u)), a = r() * 6.3, L = (1.0 + r() * 1.3) * (1.15 - u * 0.6) * reach * h * 0.22;
    const tip = p.clone().add(new THREE.Vector3(Math.cos(a) * L, (r() - 0.2) * 0.4, Math.sin(a) * L));
    if (k < tiers - 1) g.add(tube([p, p.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.25, 0)), tip], h * 0.014, h * 0.007, bark));
    pad(g, needle, tip.clone().add(new THREE.Vector3(0, 0.18, 0)), 0.9 + L * 0.35, 0.28, 0.8 + L * 0.3, 160, r, cols, 0.5); }
  pad(g, needle, top.clone().add(new THREE.Vector3(0, 0.2, 0)), 0.9, 0.35, 0.9, 140, r, cols, 0.5);
  const sw = r() * 6;
  return (t: number) => { g.rotation.z = 0.01 * Math.sin(t * 0.8 + sw); g.rotation.x = 0.006 * Math.sin(t * 1.1 + sw); };
}

/** a round broadleaf tree (maple / camphor): a forking trunk and a big crown made of several leaf pads */
export function leafTree(G: THREE.Object3D, x: number, z: number, h: number, seed: number, o: { night?: boolean; cols?: string[] } = {}) {
  const r = rng(seed), g = new THREE.Group(); g.position.set(x, 0, z); G.add(g);
  const bark = new THREE.MeshStandardMaterial({ map: barkTex(), roughness: 1, color: "#b0a090" });
  const leaf = new THREE.MeshStandardMaterial({ map: tuftTex("leaf"), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });
  const cols = (o.cols ?? (o.night ? ["#2e5a44", "#24483a", "#3a6a4c"] : ["#4f8a3a", "#3c7432", "#6aa04a", "#5a9440"])).map((c) => new THREE.Color(c));
  g.add(tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, h * 0.3, 0), new THREE.Vector3(-0.1, h * 0.5, 0.1)], h * 0.05, h * 0.03, bark));
  for (let k = 0; k < 4; k++) { const a = k * 1.6 + r(), tip = new THREE.Vector3(Math.cos(a) * h * 0.2, h * (0.62 + r() * 0.15), Math.sin(a) * h * 0.2);
    g.add(tube([new THREE.Vector3(-0.1, h * 0.48, 0.1), tip.clone().multiplyScalar(0.6).setY(h * 0.56), tip], h * 0.025, h * 0.01, bark)); }
  for (let k = 0; k < 7; k++) { const a = r() * 6.3, d = r() * h * 0.22;
    pad(g, leaf, new THREE.Vector3(Math.cos(a) * d, h * (0.66 + r() * 0.22), Math.sin(a) * d), h * 0.2, h * 0.14, h * 0.2, 220, r, cols, 0.42); }
  const sw = r() * 6;
  return (t: number) => { g.rotation.z = 0.008 * Math.sin(t * 0.9 + sw); };
}

/** grass: instanced clumps of blade cards over a ground rectangle, avoiding keep-out boxes */
const GRASS_T: { value: number }[] = [];
/** advance the wind in every grass field (call from the set's animate with the film time) */
export function grassTime(t: number) { GRASS_T.forEach((u) => (u.value = t)); }
/** a lush grass field like Rick's: clumps of thin blades, dark at the root, bright yellow-green at the tips, swaying */
export function grass(G: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, n: number, seed: number, o: { night?: boolean; avoid?: [number, number, number, number][] } = {}) {
  const r = rng(seed);
  const tex = P.paint("blades2", 512, 512, (g, w, h, rr) => { g.clearRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = w * (0.04 + rr() * 0.92), L = h * (0.22 + Math.pow(rr(), 1.7) * 0.76) * (1 - Math.abs(x / w - 0.5) * 0.9), bend = (rr() - 0.5) * 90, sh = 0.7 + rr() * 0.3, bw = 3 + rr() * 4, warm = rr();
      const gr = g.createLinearGradient(0, h, 0, h - L); gr.addColorStop(0, `rgb(${Math.round(70 * sh)},${Math.round(90 * sh)},${Math.round(60 * sh)})`); gr.addColorStop(0.45, `rgb(${Math.round(200 * sh)},${Math.round(215 * sh)},${Math.round(170 * sh)})`);
      gr.addColorStop(1, `rgb(${Math.round((235 + 20 * warm) * sh)},${Math.round(255 * sh)},${Math.round((190 - 60 * warm) * sh)})`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - bw, h); g.quadraticCurveTo(x + bend * 0.35, h - L * 0.6, x + bend, h - L); g.quadraticCurveTo(x + bend * 0.35 + bw * 0.4, h - L * 0.6, x + bw, h); g.fill(); } }, 45);
  const tU = { value: 0 }; GRASS_T.push(tU);
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.9 });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uT = tU; sh.vertexShader = "uniform float uT;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vec4 wp0 = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float k = max(position.y, 0.0) / 0.5;
      float wv = sin(uT * 1.7 + wp0.x * 0.35 + wp0.z * 0.2) * 0.6 + sin(uT * 3.1 + wp0.x * 1.3) * 0.25;
      transformed.x += wv * 0.09 * k * k; transformed.z += wv * 0.04 * k * k;`); };
  const geo = new THREE.PlaneGeometry(0.5, 0.4); geo.translate(0, 0.2, 0);
  const im = new THREE.InstancedMesh(geo, mat, n * 2), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  const cols = (o.night ? ["#2e6a52", "#25584a", "#3a7a5a", "#2a5e58"] : ["#7cc242", "#94cc48", "#5fae3a", "#a8d458", "#6aa83c", "#86bc3e"]).map((c) => new THREE.Color(c));
  let i = 0, cx = 0, cz = 0, left = 0, cc = cols[0];
  while (i < n * 2) {
    if (left <= 0) { cx = x0 + r() * (x1 - x0); cz = z0 + r() * (z1 - z0); left = 4 + Math.floor(r() * 9); cc = cols[Math.floor(r() * cols.length)]; }   // a new clump
    const x = cx + (r() + r() - 1) * 0.55, z = cz + (r() + r() - 1) * 0.45; left--;
    if (x < x0 || x > x1 || z < z0 || z > z1 || o.avoid?.some(([ax0, ax1, az0, az1]) => x > ax0 && x < ax1 && z > az0 && z < az1)) { if (r() < 0.3) left = 0; continue; }
    const s = 0.55 + r() * 0.75, a = r() * 3.14, c = cc.clone().offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.08);
    const tx = (r() - 0.5) * 0.5, tz = (r() - 0.5) * 0.5; for (const da of [0, Math.PI / 2]) { q.setFromEuler(new THREE.Euler(tx, a + da, tz)); m.compose(new THREE.Vector3(x, -0.02, z), q, new THREE.Vector3(s, s * (0.6 + r() * 0.8), s)); im.setMatrixAt(i, m); im.setColorAt(i, c); i++; } }
  im.receiveShadow = true; im.userData.cutout = true; im.userData.noPaint = true; G.add(im); return im;
}

/** a clipped shrub (tsutsuji / boxwood): a few overlapping leaf pads on the ground */
export function bush(G: THREE.Object3D, x: number, z: number, rad: number, seed: number, o: { night?: boolean; cols?: string[] } = {}) {
  const r = rng(seed), leaf = new THREE.MeshStandardMaterial({ map: tuftTex("leaf"), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });
  const cols = (o.cols ?? (o.night ? ["#2a5440", "#22463a", "#356248"] : ["#3f7a34", "#4e8a3a", "#346a2e", "#5e9a44"])).map((c) => new THREE.Color(c));
  const core = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.55, 12, 8), new THREE.MeshStandardMaterial({ color: o.night ? "#10261e" : "#1c3c1a", roughness: 1 })); core.position.set(x, rad * 0.45, z); core.scale.y = 0.6; G.add(core);
  for (let k = 0; k < 3; k++) pad(G, leaf, new THREE.Vector3(x + (r() - 0.5) * rad, rad * (0.45 + r() * 0.2), z + (r() - 0.5) * rad * 0.6), rad * 0.8, rad * 0.5, rad * 0.7, 120, r, cols, 0.32);
}
