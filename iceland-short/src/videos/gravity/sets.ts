// "This road breaks gravity": the 3D world. A country road that truly runs DOWNHILL toward -z (slope SL), surrounded by
// fields that fall toward -z even faster (so they read as "level" and the road reads as uphill), with far hills hiding the horizon. The whole world group is pitched by
// TILT in the "illusion" shots, which makes the road look like it climbs (exactly how a gravity hill fools you).
// Everything rolls toward -z = truly downhill = apparently uphill.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { mat, mesh, box, rbox, ctex, txt, TAU } from "../apple/lib";
import { rp, tx } from "./assets";
import { fitText, SERIF, HWY } from "./textfit";

export const SL = 0.05; // true road slope (down toward -z)
export const TILT = 0.12; // illusion pitch of the world (rad): makes the falling fields look level
const cl = (x: number) => Math.min(1, Math.max(0, x));
const sm = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** true road height at z (u = -z is the distance "up" the road); past the crest at u = 150 it drops away */
export const roadY = (z: number) => { const u = -z; return -SL * u - 0.0025 * Math.max(0, u - 150) ** 2; };
/** terrain height: ditch, banks, fields falling toward the crest faster than the road (the false level), hills closing every horizon */
export const groundY = (x: number, z: number) => {
  const d = Math.abs(x), u = -z; let y = roadY(z);
  if (d < 4.6 && u < 168) return y - 0.04;
  y -= 0.22 * sm(4.6, 5.3, d) * (1 - sm(6.2, 8.5, d));
  y += sm(7, 70, d) * 5 - sm(8, 40, d) * Math.min(150, Math.max(0, u + 25)) * 0.07;
  y += sm(165, 300, u) * 95 + sm(70, 250, -u) * 32 + sm(140, 330, d) * 70;
  y += (Math.sin(x * 0.045 + 1.3) * Math.sin(z * 0.038) * 2.4 + Math.sin(x * 0.11 + z * 0.05) * 0.7) * sm(10, 45, d);
  return y;
};

const rep = (t: THREE.Texture, rx: number, ry: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); c.anisotropy = 8; c.needsUpdate = true; c.colorSpace = THREE.SRGBColorSpace; return c; };
const tm = (t: THREE.Texture, rough = 0.85, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ map: t, roughness: rough, ...extra });
const noInk = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => { c.userData.noInk = true; }); return o; };
const jit = (hex: string, r: () => number, k = 14) => { const c = new THREE.Color(hex); const l = (r() - 0.5) * k / 255; c.r = cl(c.r + l); c.g = cl(c.g + l); c.b = cl(c.b + l); return "#" + c.getHexString(); };

// ---------------- textures ----------------
const grassT = () => ctex("gv_grass", 512, 512, (g, r) => { g.fillStyle = "#79b543"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { const x = r() * 512, y = r() * 512, l = 6 + r() * 16; g.strokeStyle = ["#5f9e36", "#8cc552", "#a6d062", "#6aa83c", "#4f8a2f", "#b9d873"][Math.floor(r() * 6)]; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 6, y - l * 0.5, x + (r() - 0.5) * 8, y - l); g.stroke(); } });
const roadT = () => ctex("gv_road", 256, 1024, (g, r) => { g.fillStyle = "#57595f"; g.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "30,30,36" : "150,150,156"},${r() * 0.25})`; g.fillRect(r() * 256, r() * 1024, 2, 2); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = "rgba(25,25,30,0.35)"; g.lineWidth = 1.5; g.beginPath(); let x = r() * 256, y = r() * 1024; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 30; y += r() * 40; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = "#b9a88a"; g.fillRect(0, 0, 18, 1024); g.fillRect(238, 0, 18, 1024); // gravel shoulders
  g.fillStyle = "#f2f0ea"; g.fillRect(22, 0, 7, 1024); g.fillRect(227, 0, 7, 1024);
  g.fillStyle = "#f2c230"; g.fillRect(122, 0, 4, 1024); g.fillRect(130, 0, 4, 1024); });
const leafT = (c: string) => ctex("gv_leaf" + c, 256, 256, (g, r) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(20,50,10,0.22)" : "rgba(220,255,160,0.18)"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 3 + r() * 6, 2 + r() * 4, r() * 3, 0, TAU); g.fill(); } });
const barkT = () => ctex("gv_bark", 128, 256, (g, r) => { g.fillStyle = "#6b4a32"; g.fillRect(0, 0, 128, 256); for (let i = 0; i < 70; i++) { g.strokeStyle = r() < 0.5 ? "#4a3222" : "#85603f"; g.lineWidth = 2 + r() * 3; const x = r() * 128; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, 80, x - 8, 170, x + 4, 256); g.stroke(); } });
const boardsT = (c: string, key: string) => ctex("gv_boards" + key, 512, 512, (g, r) => { g.fillStyle = c; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) { g.fillStyle = jit(c, r, 18); g.fillRect(i * 32 + 1, 0, 30, 512); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(i * 32, 0, 2, 512); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${r() * 0.06})`; g.fillRect(r() * 512, r() * 512, 2, 6); } });
const clapT = () => ctex("gv_clap", 256, 256, (g, r) => { g.fillStyle = "#f2efe6"; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 16; j++) { g.fillStyle = "rgba(90,90,110,0.22)"; g.fillRect(0, j * 16 + 13, 256, 3); g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(0, j * 16, 256, 2); } for (let i = 0; i < 400; i++) { g.fillStyle = "rgba(120,110,100,0.06)"; g.fillRect(r() * 256, r() * 256, 3, 1); } });
const shingleT = (c: string) => ctex("gv_shingle" + c, 256, 256, (g, r) => { g.fillStyle = "#2a2a30"; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { g.fillStyle = jit(c, r, 16); g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } });
const strawT = () => ctex("gv_straw", 256, 256, (g, r) => { g.fillStyle = "#d9b25a"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { g.strokeStyle = ["#c79a3e", "#e8c877", "#b8873a", "#f0d690"][Math.floor(r() * 4)]; g.lineWidth = 1 + r() * 1.5; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14 + r() * 20, y + (r() - 0.5) * 6); g.stroke(); } });
const spiralT = () => ctex("gv_spiral", 256, 256, (g) => { g.fillStyle = "#d9b25a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#a87c34"; g.lineWidth = 4; g.beginPath(); for (let a = 0; a < 40; a += 0.05) { const rr = 4 + a * 3; g.lineTo(128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr); } g.stroke(); });
/** the hand-painted barn sign: GRAVITY ROAD + price */
export const signT = (price: string) => ctex("gv_price" + price, 2048, 912, (g, r) => { const w = tx("wood_diff")?.image as CanvasImageSource | undefined;
  if (w) g.drawImage(w, 0, 0, 2048, 912); else { g.fillStyle = "#8a6a4a"; g.fillRect(0, 0, 2048, 912); }
  g.fillStyle = "rgba(238,226,198,0.74)"; g.fillRect(0, 0, 2048, 912); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(110,80,40,${r() * 0.1})`; g.fillRect(r() * 2048, r() * 912, 14, 3); }
  g.save(); g.translate(740, 480); g.rotate(-0.04); fitText(g, "price board", price, 0, 0, 600, "#1d3f86", 1110, { fam: SERIF, italic: true, w: 900, shadow: [10, 10, "rgba(40,30,20,0.35)"] }); g.restore();
  fitText(g, "price board", "a ride", 1640, 600, 190, "#7a2a20", 700, { fam: SERIF, italic: true, w: 700 }); });
const hwyT = () => { const W = 2048, H = 910, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d")!;
  g.fillStyle = "#1f6b3a"; g.fillRect(0, 0, W, H); const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "rgba(255,255,255,0.06)"); gr.addColorStop(1, "rgba(0,0,0,0.08)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const bi = 46, bw = 26; g.strokeStyle = "#f4f6f2"; g.lineWidth = bw; g.beginPath(); g.roundRect(bi, bi, W - 2 * bi, H - 2 * bi, 64); g.stroke();
  const inner = W - 2 * (bi + bw);
  fitText(g, "highway sign", "GRAVITY HILL", W / 2, H * 0.41, 330, "#f4f6f2", inner, { w: 800, fam: HWY, margin: 0.06 });
  fitText(g, "highway sign", "NEXT ½ MILE", W / 2, H * 0.74, 190, "#f4f6f2", inner, { w: 800, fam: HWY, margin: 0.06 });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; return t; };
/** tiny hidden channel sticker (muted, small) */
const subT = (bg: string, fg: string, key: string) => ctex("gv_sub" + key, 256, 64, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 256, 64); txt(g, "SUBSCRIBE", 128, 33, 34, fg, { w: 800 }); });
const subSticker = (p: THREE.Object3D, w: number, bg: string, fg: string, key: string, x: number, y: number, z: number, ry = 0) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: subT(bg, fg, key), roughness: 0.7 })); s.position.set(x, y, z); s.rotation.y = ry; noInk(s); p.add(s); return s; };

// ---------------- props ----------------
const blob = (r: number, seed: number, detail = 2) => { const ge = new THREE.IcosahedronGeometry(r, detail); const p = ge.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.13 * Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 2.7 + seed * 1.7) + 0.08 * Math.sin(v.z * 4.3 + seed * 0.3); v.multiplyScalar(n); v.y *= 0.82; p.setXYZ(i, v.x, v.y, v.z); }
  ge.computeVertexNormals(); return ge; };
const leafMats = ["#4f8f34", "#5fa03c", "#6aab43", "#3f7d2c"].map((c) => tm(rep(leafT(c), 2, 2), 0.9));
/** broadleaf tree: trunk with branches, a crown of lumpy leaf blobs */
export const tree = (p: THREE.Object3D, x: number, z: number, s = 1, seed = 1) => { const g = new THREE.Group(); g.position.set(x, groundY(x, z) - 0.2, z); g.scale.setScalar(s); g.rotation.y = seed; p.add(g);
  const bk = tm(rep(barkT(), 1, 2), 0.95);
  mesh(new THREE.CylinderGeometry(0.32, 0.55, 4.4, 10), bk, 0, 2.2, 0, g);
  for (let k = 0; k < 4; k++) { const a = seed * 2 + k * 1.6; const br = mesh(new THREE.CylinderGeometry(0.1, 0.24, 2.6, 7), bk, Math.cos(a) * 0.7, 4.4, Math.sin(a) * 0.7, g); br.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); }
  const n = 9; for (let k = 0; k < n; k++) { const a = (k / n) * TAU + seed, rr = k === 0 ? 0 : 1.9 + (k % 3) * 0.4; mesh(blob(1.7 + (k % 3) * 0.35, seed * 7 + k), leafMats[(k + seed) % 4], Math.cos(a) * rr, 5.6 + (k % 2) * 0.9 + (k === 0 ? 1.0 : 0), Math.sin(a) * rr, g); }
  return g; };
const post = (r: number, h: number) => new THREE.CylinderGeometry(r, r * 1.1, h, 7);

// ---------------- vehicles ----------------
const wheel = (p: THREE.Object3D, x: number, y: number, z: number, r: number, w = 0.26, alloy = false) => { const wh = new THREE.Group(); wh.position.set(x, y, z); p.add(wh); wh.userData.wheel = r;
  const prof = [[0.6, -0.5], [0.86, -0.5], [0.97, -0.42], [1.0, -0.25], [1.0, 0.25], [0.97, 0.42], [0.86, 0.5], [0.6, 0.5]].map(([a, b]) => new THREE.Vector2(a * r, b * w));
  const tyre = mesh(new THREE.LatheGeometry(prof, 32).rotateZ(Math.PI / 2), mat("#17171a", 0.88), 0, 0, 0, wh); tyre.castShadow = true;
  const rimM = alloy ? mat("#2b2e33", 0.25, 0.85) : mat("#c9ccd2", 0.3, 0.8);
  mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w * 0.8, 28).rotateZ(Math.PI / 2), mat("#1a1b1e", 0.6, 0.4), 0, 0, 0, wh);
  for (const sd of [-1, 1]) { mesh(new THREE.TorusGeometry(r * 0.6, r * 0.03, 6, 28).rotateY(Math.PI / 2), rimM, sd * w * 0.38, 0, 0, wh); mesh(new THREE.CylinderGeometry(r * 0.15, r * 0.15, 0.03, 14).rotateZ(Math.PI / 2), rimM, sd * w * 0.42, 0, 0, wh);
    for (let q = 0; q < (alloy ? 10 : 6); q++) { const k = box(wh, 0.025, r * 0.48, alloy ? 0.035 : 0.06, rimM, sd * w * 0.39, 0, 0, 0.008); k.geometry.translate(0, r * 0.3, 0); k.rotation.x = (q * TAU) / (alloy ? 10 : 6) + (alloy && q % 2 ? 0.12 : 0); } }
  return wh; };
const glassM = () => new THREE.MeshStandardMaterial({ color: "#2b3c52", roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.55, depthWrite: false });
/** a small car facing -z; returns the group (driver seat at local (-0.4, 0.9, 0.2)) */
const paint = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, metalness: 0.25, clearcoat: 1.0, clearcoatRoughness: 0.04 });
/** smooth lofted shell along z: stations [z, halfWidth, yBottom, yTop] with superellipse sections, capped ends */
const loftPts = (st: number[][], seg: number, n: number) => { const pos: number[] = [], idx: number[] = [], S = st.length;
  for (const [z, hw, y0, y1] of st) { const cy = (y0 + y1) / 2, hh = (y1 - y0) / 2;
    for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU, c = Math.cos(a), sn = Math.sin(a); pos.push(hw * Math.sign(c) * Math.abs(c) ** (2 / n), cy + hh * Math.sign(sn) * Math.abs(sn) ** (2 / n), z); } }
  for (let j = 0; j < S - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg), c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
  for (const [j, front] of [[0, true], [S - 1, false]] as [number, boolean][]) { const [z, , y0, y1] = st[j]; const ci = pos.length / 3; pos.push(0, (y0 + y1) / 2, z);
    for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg); if (front) idx.push(ci, b, a); else idx.push(ci, a, b); } }
  return { pos, idx }; };
const loft = (st: number[][], seg = 36, n = 3.0) => { const { pos, idx } = loftPts(st, seg, n); const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals(); return ge; };
const stations = (n: number, z0: number, z1: number) => Array.from({ length: n }, (_, k) => z0 + (z1 - z0) * (0.5 - 0.5 * Math.cos((Math.PI * k) / (n - 1))));
const HL = 2.3, carHW = (z: number) => { const zn = z / HL, e = zn < 0 ? 3.0 : 4.0; return 0.92 * (0.32 + 0.68 * (1 - Math.abs(zn) ** e) ** (1 / e)); };
/** a modern sedan facing -z: smooth clearcoat body, dark tinted glass greenhouse, LED light strips, black mirrors, dark alloys */
export const car = (p: THREE.Object3D, color: string) => { const g = new THREE.Group(); g.name = "car"; p.add(g); const body = paint(color);
  const blkG = new THREE.MeshPhysicalMaterial({ color: "#0c0d10", roughness: 0.2, metalness: 0.3, clearcoat: 1 }), blkM = mat("#111114", 0.7), chrome = mat("#e0e4ea", 0.12, 1.0);
  const st = stations(28, -HL, HL).map((z) => { const zn = z / HL; let T = 0.92; if (zn < -0.33) T = 0.9 - 0.2 * ((-0.33 - zn) / 0.67) ** 1.5; else if (zn > 0.5) T = 0.96 - 0.06 * ((zn - 0.5) / 0.5) ** 2;
    const B = 0.3 + 0.05 * Math.abs(zn) ** 3, c = (T + B) / 2, e = 0.55 + 0.45 * (1 - Math.abs(zn) ** 6) ** (1 / 6); return [z, carHW(z), c + (B - c) * e, c + (T - c) * e]; });
  const bm = new THREE.Mesh(loft(st, 40, 3.2), body); bm.castShadow = bm.receiveShadow = true; g.add(bm);
  // greenhouse: one smooth loft, painted roof on top, dark tinted glass everywhere else (the driver shows through)
  { const cs = stations(18, -0.88, 1.8).map((z) => { const sN = (z - 0.46) / 1.34; let top: number;
      if (z < -0.05) top = 0.9 + 0.48 * Math.sin(((z + 0.88) / 0.83) * Math.PI / 2) ** 0.8; else if (z < 0.75) top = 1.38 - 0.03 * ((z + 0.05) / 0.8); else top = 1.35 - 0.39 * ((z - 0.75) / 1.05) ** 1.25;
      return [z, 0.84 * (0.82 + 0.18 * (1 - Math.abs(sN) ** 4) ** 0.25), 0.86, Math.max(0.9, top)]; });
    const { pos, idx } = loftPts(cs, 40, 2.6); const roof: number[] = [], glass: number[] = [], P = (k: number) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
    for (let k = 0; k < idx.length; k += 3) { const a = P(idx[k]), b = P(idx[k + 1]), c = P(idx[k + 2]), nrm = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), cz = (a.z + b.z + c.z) / 3;
      (nrm.y > 0.8 && cz > -0.1 && cz < 0.82 ? roof : glass).push(idx[k], idx[k + 1], idx[k + 2]); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex([...glass, ...roof]); ge.addGroup(0, glass.length, 0); ge.addGroup(glass.length, roof.length, 1); ge.computeVertexNormals();
    const gl = new THREE.MeshPhysicalMaterial({ color: "#0e141b", roughness: 0.04, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.62, depthWrite: false, envMapIntensity: 1.5 });
    const gm = new THREE.Mesh(ge, [gl, body]); gm.renderOrder = 5; gm.castShadow = true; noInk(gm); g.add(gm); g.userData.glass = gm; }
  box(g, 0.07, 0.5, 0.07, blkG, 0.83, 1.12, 0.32, 0.02); box(g, 0.07, 0.5, 0.07, blkG, -0.83, 1.12, 0.32, 0.02); // B pillars
  // lights: thin LED headlight strips in black housings + a light bar across the black front band; full-width LED tail bar
  for (const sd of [-1, 1]) { const hx = sd * 0.56, hz = -2.19 + Math.abs(hx) * 0.08; const hs = box(g, 0.5, 0.12, 0.08, blkG, hx, 0.75, hz, 0.04); hs.rotation.y = sd * 0.28;
    const led = mesh(new THREE.BoxGeometry(0.44, 0.032, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.1) }), hx, 0.77, hz - 0.045, g); led.rotation.y = sd * 0.28; noInk(led);
    const drl = mesh(new THREE.BoxGeometry(0.12, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.8, 1.75) }), sd * 0.78, 0.72, hz + 0.12, g); drl.rotation.y = sd * 0.9; noInk(drl); }
  box(g, 0.66, 0.07, 0.06, blkG, 0, 0.76, -2.26, 0.03); { const bar = mesh(new THREE.BoxGeometry(0.6, 0.014, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.55) }), 0, 0.765, -2.295, g); noInk(bar); }
  box(g, 1.15, 0.17, 0.12, blkG, 0, 0.46, -2.2, 0.06); for (let k = 0; k < 4; k++) box(g, 1.05, 0.012, 0.02, blkM, 0, 0.41 + k * 0.035, -2.26, 0.004);
  box(g, 1.5, 0.05, 0.05, blkG, 0, 0.94, 2.27, 0.02); { const tb = mesh(new THREE.BoxGeometry(1.44, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 0.08, 0.06) }), 0, 0.94, 2.3, g); noInk(tb); }
  for (const sd of [-1, 1]) { const tl = mesh(new THREE.BoxGeometry(0.3, 0.07, 0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.06, 0.05) }), sd * 0.68, 0.9, 2.2, g); tl.rotation.y = sd * -0.4; noInk(tl); }
  const plate = ctex("gv_plate", 512, 128, (q) => { q.fillStyle = "#f4f4f0"; q.fillRect(0, 0, 512, 128); q.strokeStyle = "#1d3f86"; q.lineWidth = 8; q.strokeRect(6, 6, 500, 116); fitText(q, "licence plate", "GEOCIST", 256, 70, 84, "#1d3f86", 500, { w: 800 }); });
  for (const [z, y, ry] of [[-2.27, 0.56, Math.PI], [2.29, 0.66, 0]] as [number, number, number][]) { const pl = mesh(new THREE.PlaneGeometry(0.5, 0.125), new THREE.MeshStandardMaterial({ map: plate, roughness: 0.5 }), 0, y, z, g); pl.rotation.y = ry; noInk(pl); }
  // mirrors, handles, door seams, side skirts, wheel arches
  for (const sd of [-1, 1]) { box(g, 0.05, 0.05, 0.12, blkG, sd * 0.88, 0.97, -0.58, 0.02); box(g, 0.1, 0.13, 0.22, blkG, sd * 0.98, 1.02, -0.6, 0.05);
    for (const z of [-0.25, 0.75]) box(g, 0.012, 0.022, 0.17, chrome, sd * (carHW(z) + 0.004), 0.84, z, 0.008);
    for (const z of [-0.82, 0.28, 1.3]) box(g, 0.008, 0.4, 0.008, blkM, sd * (carHW(z) + 0.002), 0.62, z, 0.002);
    box(g, 0.05, 0.08, 1.9, blkG, sd * (carHW(0.2) - 0.03), 0.36, 0.2, 0.03);
    for (const z of [-1.42, 1.42]) { const a = mesh(new THREE.CircleGeometry(0.43, 28), mat("#060607", 0.9), sd * (carHW(z) - 0.01), 0.36, z, g); a.rotation.y = sd * Math.PI / 2; noInk(a);
      const fl = mesh(new THREE.TorusGeometry(0.43, 0.025, 6, 28, Math.PI), blkG, sd * (carHW(z) - 0.005), 0.36, z, g); fl.rotation.y = sd * Math.PI / 2; } }
  for (const wx of [-0.8, 0.8]) for (const wz of [-1.42, 1.42]) wheel(g, wx, 0.34, wz, 0.34, 0.24, true);
  g.userData.seat = [-0.36, 0.42, 0.2];
  return g; };
/** a North American conventional ("Type C") school bus facing -z: long hood, glossy clearcoat yellow body, white roof, rub rails,
 *  separate framed windows, folding door, STOP arm, warning lights; returns group + the kid anchor points (+ animated parts in userData) */
export const bus = (p: THREE.Object3D) => { const g = new THREE.Group(); g.name = "bus"; p.add(g);
  const Y = new THREE.MeshPhysicalMaterial({ color: "#F7B500", roughness: 0.3, metalness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.06 });
  const blk = mat("#131316", 0.45), rub = mat("#0e0e10", 0.6), wht = new THREE.MeshPhysicalMaterial({ color: "#f2f2ee", roughness: 0.4, clearcoat: 0.5 }), chrome = mat("#dfe3e8", 0.14, 1.0);
  const gl = new THREE.MeshPhysicalMaterial({ color: "#16202a", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 1.6 });
  const L0 = -3.95, L1 = 5.3, BL = L1 - L0, BC = (L0 + L1) / 2;
  // body: lower panel, roof cap (rounded), white roof, chassis
  box(g, 2.44, 1.27, BL, Y, 0, 1.335, BC, 0.13);
  box(g, 2.44, 0.52, BL, Y, 0, 2.94, BC, 0.22); box(g, 2.12, 0.05, BL - 0.4, wht, 0, 3.2, BC, 0.025);
  box(g, 2.2, 0.4, BL + 1.3, blk, 0, 0.55, BC - 0.65, 0.05);
  { const lin = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.9, BL - 0.1), new THREE.MeshStandardMaterial({ color: "#2c2f35", roughness: 0.9, side: THREE.BackSide })); lin.position.set(0, 2.3, BC); noInk(lin); g.add(lin); }
  // three black rub rails per side, window band frames, pillars, glass
  const winZ = (s: number) => { const z: number[] = []; for (let k = 0; k < 8; k++) z.push((s > 0 ? L0 + 1.55 : L0 + 0.75) + k * (s > 0 ? 0.99 : 1.08)); return z; };
  for (const s of [-1, 1]) { for (const y of [0.9, 1.3, 1.72]) box(g, 0.05, 0.065, BL - 0.25, rub, s * 1.235, y, BC, 0.02);
    box(g, 0.06, 0.08, BL - 0.1, blk, s * 1.21, 1.99, BC, 0.02); box(g, 0.06, 0.08, BL - 0.1, blk, s * 1.21, 2.66, BC, 0.02);
    const zs = winZ(s), w = 0.84;
    for (const z of zs) { const pane = mesh(new THREE.PlaneGeometry(w, 0.6), gl, s * 1.215, 2.325, z, g); pane.rotation.y = s * Math.PI / 2; pane.renderOrder = 5; noInk(pane);
      for (const dz of [-1, 1]) box(g, 0.05, 0.62, 0.05, blk, s * 1.218, 2.325, z + dz * (w / 2 + 0.02), 0.01); for (const dy of [-1, 1]) box(g, 0.05, 0.045, w + 0.08, blk, s * 1.218, 2.325 + dy * 0.3, z, 0.01);
      box(g, 0.04, 0.03, w, blk, s * 1.222, 2.43, z, 0.005); }
    for (let k = 0; k <= zs.length; k++) { const z0 = k === 0 ? (s > 0 ? L0 + 1.05 : L0 + 0.05) : zs[k - 1] + w / 2 + 0.045, z1 = k === zs.length ? L1 - 0.05 : zs[k] - w / 2 - 0.045; if (z1 > z0) box(g, 0.1, 0.62, z1 - z0, Y, s * 1.17, 2.325, (z0 + z1) / 2, 0.01); }
  }
  // side lettering
  const lett = ctex("gv_busname", 2048, 128, (q) => { fitText(q, "bus side lettering", "GEOCIST SCHOOL DISTRICT", 1024, 66, 96, "#141414", 2048, { w: 800, margin: 0.03 }); });
  for (const s of [-1, 1]) { const n = mesh(new THREE.PlaneGeometry(4.6, 0.29), new THREE.MeshStandardMaterial({ map: lett, transparent: true, roughness: 0.5 }), s * 1.268, 1.5, BC + 0.4, g); n.rotation.y = s * Math.PI / 2; noInk(n); }
  // front: windshield, SCHOOL BUS sign with red + amber warning lights, hood, grille, round headlights, bumper, mirrors
  for (const s of [-1, 1]) { const ws = mesh(new THREE.PlaneGeometry(1.08, 0.66), gl, s * 0.57, 2.33, L0 - 0.012, g); ws.rotation.y = Math.PI; ws.renderOrder = 5; noInk(ws); }
  box(g, 2.3, 0.07, 0.06, blk, 0, 1.99, L0 - 0.01, 0.01); box(g, 2.3, 0.07, 0.06, blk, 0, 2.67, L0 - 0.01, 0.01); box(g, 0.07, 0.7, 0.06, blk, 0, 2.33, L0 - 0.015, 0.01);
  const sbT = ctex("gv_schoolbus2", 1024, 192, (q) => { q.fillStyle = "#F7B500"; q.fillRect(0, 0, 1024, 192); q.strokeStyle = "#141414"; q.lineWidth = 14; q.strokeRect(7, 7, 1010, 178); fitText(q, "SCHOOL BUS sign", "SCHOOL BUS", 512, 100, 130, "#141414", 1024 - 28, { w: 900 }); });
  const sb = mesh(new THREE.PlaneGeometry(1.15, 0.216), new THREE.MeshStandardMaterial({ map: sbT, roughness: 0.4 }), 0, 2.93, L0 - 0.012, g); sb.rotation.y = Math.PI; noInk(sb);
  const lights: THREE.MeshBasicMaterial[] = [];
  for (const [x, c] of [[-1.02, "red"], [-0.76, "amb"], [0.76, "amb"], [1.02, "red"]] as [number, string][]) { box(g, 0.24, 0.24, 0.08, blk, x, 2.93, L0 - 0.03, 0.04);
    const lm = new THREE.MeshBasicMaterial({ color: c === "red" ? new THREE.Color(0.5, 0.04, 0.03) : new THREE.Color(0.55, 0.3, 0.03) }); lm.userData.kind = c; lights.push(lm); const l = mesh(new THREE.CircleGeometry(0.085, 18), lm, x, 2.93, L0 - 0.075, g); l.rotation.y = Math.PI; noInk(l);
    const hood = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 18, 1, true, 0, Math.PI), blk, x, 2.95, L0 - 0.1, g); hood.rotation.x = Math.PI / 2; }
  const HZ = L0 - 0.78; box(g, 1.62, 0.78, 1.56, Y, 0, 1.38, HZ, 0.2); for (const s of [-1, 1]) box(g, 0.42, 0.42, 1.6, Y, s * 1.0, 1.16, HZ - 0.02, 0.17);
  box(g, 1.9, 0.08, 0.12, blk, 0, 1.78, L0 - 0.02, 0.03);
  box(g, 1.24, 0.7, 0.08, chrome, 0, 1.26, HZ - 0.8, 0.04); box(g, 1.1, 0.58, 0.06, blk, 0, 1.26, HZ - 0.82, 0.02); for (let k = 0; k < 6; k++) box(g, 1.06, 0.025, 0.03, chrome, 0, 1.03 + k * 0.093, HZ - 0.86, 0.005);
  for (const s of [-1, 1]) { box(g, 0.34, 0.34, 0.12, blk, s * 0.84, 1.22, HZ - 0.79, 0.06); mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 24), chrome, s * 0.84, 1.22, HZ - 0.86, g);
    const hl = mesh(new THREE.CircleGeometry(0.115, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.65, 1.45) }), s * 0.84, 1.22, HZ - 0.865, g); hl.rotation.y = Math.PI; noInk(hl); }
  box(g, 2.5, 0.3, 0.24, blk, 0, 0.66, HZ - 0.95, 0.06);
  for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 6), blk, s * 1.12, 1.62, HZ - 0.55, g); const cm = mesh(new THREE.SphereGeometry(0.13, 14, 10), mat("#1a1c20", 0.15, 0.6), s * 1.12, 2.0, HZ - 0.55, g); cm.scale.set(1, 0.8, 0.5);
    box(g, 0.32, 0.03, 0.03, blk, s * 1.38, 2.35, L0 + 0.08, 0.01); box(g, 0.07, 0.42, 0.13, blk, s * 1.55, 2.3, L0 + 0.08, 0.02); }
  // folding entry door (right side), STOP arm (left side)
  { const dz = L0 + 0.55; box(g, 0.06, 2.2, 0.98, blk, 1.235, 1.6, dz, 0.02); for (const k of [-1, 1]) for (const y of [1.05, 2.15]) { const dp = mesh(new THREE.PlaneGeometry(0.36, y > 2 ? 0.8 : 1.1), gl, 1.27, y, dz + k * 0.22, g); dp.rotation.y = Math.PI / 2; dp.renderOrder = 5; noInk(dp); }
    box(g, 0.05, 2.1, 0.04, chrome, 1.27, 1.6, dz, 0.01); box(g, 0.3, 0.06, 1.0, metalStep(), 1.1, 0.45, dz, 0.01); }
  const stop = new THREE.Group(); stop.position.set(-1.25, 1.55, L0 + 1.35); g.add(stop);
  const stopT = ctex("gv_stoparm", 256, 256, (q) => { q.translate(128, 128); q.rotate(Math.PI / 8); q.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; q.lineTo(Math.cos(a) * 124, Math.sin(a) * 124); } q.closePath(); q.fillStyle = "#f4f4f0"; q.fill(); q.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; q.lineTo(Math.cos(a) * 110, Math.sin(a) * 110); } q.closePath(); q.fillStyle = "#c8141c"; q.fill(); q.rotate(-Math.PI / 8); fitText(q, "STOP arm", "STOP", 0, 4, 84, "#f4f4f0", 190, { w: 900 }); });
  const arm = new THREE.Group(); stop.add(arm); box(arm, 0.08, 0.1, 0.1, blk, 0, 0, 0, 0.02);
  const octM = new THREE.MeshStandardMaterial({ map: stopT, transparent: true, alphaTest: 0.5, roughness: 0.4 }); const oct = mesh(new THREE.PlaneGeometry(0.62, 0.62), octM, -0.004, 0, 0.38, arm); oct.rotation.y = -Math.PI / 2; noInk(oct); const octB = mesh(new THREE.PlaneGeometry(0.62, 0.62), octM, 0.004, 0, 0.38, arm); octB.rotation.y = Math.PI / 2; noInk(octB);
  for (const y of [-0.24, 0.24]) { const sl = mesh(new THREE.CircleGeometry(0.045, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.1, 0.08) }), -0.005, y, 0.38, arm); sl.rotation.y = -Math.PI / 2; noInk(sl); }
  // rear: emergency door, tail lights, bumper (hidden sticker)
  const rw = mesh(new THREE.PlaneGeometry(0.9, 0.62), gl, 0, 2.33, L1 + 0.012, g); rw.renderOrder = 5; noInk(rw); box(g, 1.05, 2.05, 0.04, blk, 0, 1.75, L1 + 0.005, 0.01); box(g, 0.96, 1.95, 0.05, Y, 0, 1.75, L1 + 0.01, 0.01);
  { const rp2 = mesh(new THREE.PlaneGeometry(0.86, 0.6), gl, 0, 2.33, L1 + 0.04, g); rp2.renderOrder = 5; noInk(rp2); }
  for (const s of [-1, 1]) for (const y of [1.0, 1.32]) { const tl = mesh(new THREE.CircleGeometry(0.1, 18), new THREE.MeshBasicMaterial({ color: y < 1.1 ? new THREE.Color(1.4, 0.08, 0.06) : new THREE.Color(1.3, 0.6, 0.05) }), s * 0.92, y, L1 + 0.012, g); noInk(tl); }
  box(g, 2.52, 0.3, 0.24, blk, 0, 0.66, L1 + 0.1, 0.06);
  subSticker(g, 0.42, "#2a2a2e", "#55555c", "bus", 0.75, 0.66, L1 + 0.225); // hidden sticker on the rear bumper
  for (const wx of [-1.02, 1.02]) { wheel(g, wx, 0.5, HZ + 0.05, 0.5, 0.3); wheel(g, wx * 0.98, 0.5, 3.0, 0.5, 0.46); }
  const seats: [number, number, number][] = []; for (let r = 0; r < 6; r++) for (const s of [-1, 1]) seats.push([s * 0.6, 1.42, L0 + 1.55 + r * 1.42]);
  g.userData.stop = arm; g.userData.lights = lights; g.userData.signs = { sb, oct, lett: g.children.filter((c) => (c as THREE.Mesh).material && ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).map === lett)[1] };
  return { g, seats }; };
const metalStep = () => mat("#8a8e96", 0.4, 0.7);

// ---------------- buildings ----------------
const gableShape = (w: number, h: number, peak: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(0, h + peak); s.lineTo(-w / 2, h); s.closePath(); return s; };
const gambrelShape = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(w * 0.36, h + 2.0); s.lineTo(0, h + 3.0); s.lineTo(-w * 0.36, h + 2.0); s.lineTo(-w / 2, h); s.closePath(); return s; };
const extrude = (sh: THREE.Shape, depth: number, m: THREE.Material | THREE.Material[]) => { const ge = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); ge.translate(0, 0, -depth / 2); const o = new THREE.Mesh(ge, m); o.castShadow = o.receiveShadow = true; return o; };

export type Sets = ReturnType<typeof buildSets>;
export const buildSets = (root: THREE.Group) => {
  const world = new THREE.Group(); root.add(world);
  // terrain: a grid that is dense near the road
  const xs: number[] = []; for (let x = -380; x <= 380;) { xs.push(x); const d = Math.abs(x); x += d < 8 ? 0.4 : d < 30 ? 1.2 : d < 80 ? 3 : 8; }
  const zs: number[] = []; for (let z = -420; z <= 300;) { zs.push(z); z += z > -200 && z < 60 ? 1.5 : 6; }
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), idx: number[] = [];
  const pal = ["#79b543", "#8cc24c", "#a9c74e", "#6aa83c", "#c9b85a", "#8ab84a", "#5e9a37"].map((c) => new THREE.Color(c));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = xs[i], z = zs[j], k = j * nx + i, d = Math.abs(x); pos.set([x, groundY(x, z), z], k * 3); uv.set([x / 5, z / 5], k * 2);
    const cell = Math.floor((x + 1000) / 46) * 7 + Math.floor((z + 1000) / 58) * 13, c = d < 18 ? pal[0].clone() : pal[cell % pal.length].clone();
    if (d > 4.5 && d < 5.4) c.set("#b9a88a"); const n = 0.92 + 0.08 * Math.sin(x * 0.3 + z * 0.17) * Math.sin(z * 0.23); c.multiplyScalar(n); col.set([c.r, c.g, c.b], k * 3); }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); tg.setAttribute("color", new THREE.BufferAttribute(col, 3)); tg.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); tg.setIndex(idx); tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: rep(grassT(), 1, 1), vertexColors: true, roughness: 0.95 })); terrain.name = "terrain"; terrain.receiveShadow = true; noInk(terrain); world.add(terrain);
  // the road strip, following roadY, with a slight crown
  { const L0 = 70, L1 = -190, segs = 520, rg = new THREE.PlaneGeometry(9.0, L0 - L1, 6, segs); rg.rotateX(-Math.PI / 2); const p = rg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + (L0 + L1) / 2; p.setXYZ(i, x, roadY(z) + 0.02 - x * x * 0.0025, z); } rg.computeVertexNormals();
    const road = new THREE.Mesh(rg, tm(rep(roadT(), 1, (L0 - L1) / 14), 1.0, { normalMap: rp("asphalt_nor", 2.2, (L0 - L1) / 4) ?? undefined, roughnessMap: rp("asphalt_rough", 2.2, (L0 - L1) / 4) ?? undefined, normalScale: new THREE.Vector2(0.8, 0.8) })); road.receiveShadow = true; noInk(road); world.add(road); }
  // grass blades + wildflowers along the verges (instanced)
  { const bg = new THREE.PlaneGeometry(0.07, 0.55, 1, 3); bg.translate(0, 0.275, 0); const bp = bg.attributes.position as THREE.BufferAttribute, bc: number[] = [];
    for (let i = 0; i < bp.count; i++) { const v = bp.getY(i) / 0.55; bp.setX(i, bp.getX(i) * (1 - v * 0.85)); bp.setZ(i, v * v * 0.12); const k = 0.45 + 0.55 * v; bc.push(k, k, k); } bg.setAttribute("color", new THREE.Float32BufferAttribute(bc, 3)); bg.computeVertexNormals();
    const N = 26000, im = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), N); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
    let s = 7; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; const gc = ["#6aab3c", "#7fbd48", "#93c955", "#5a9a34", "#a8cf5c", "#86b84a"].map((c) => new THREE.Color(c));
    for (let i = 0; i < N; i++) { const side = r() < 0.5 ? -1 : 1, d = 5.1 + Math.pow(r(), 1.8) * 16, z = 45 - r() * 215, x = side * d; P.set(x, groundY(x, z) - 0.02, z); E.set((r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.5); Q.setFromEuler(E); const k = 0.6 + r() * 0.9; S.set(k, k * (0.7 + r() * 0.8), k); M.compose(P, Q, S); im.setMatrixAt(i, M); im.setColorAt(i, gc[Math.floor(r() * gc.length)]); }
    im.name = "grass"; im.receiveShadow = true; noInk(im); world.add(im);
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 2600); const fc = ["#ffffff", "#f6d54a", "#f2a6c8", "#c9a6f2"].map((c) => new THREE.Color(c));
    for (let i = 0; i < 2600; i++) { const side = r() < 0.5 ? -1 : 1, d = 5.6 + r() * 14, z = 40 - r() * 200, x = side * d; P.set(x, groundY(x, z) + 0.3 + r() * 0.25, z); M.compose(P, Q.identity(), S.setScalar(0.8 + r())); fl.setMatrixAt(i, M); fl.setColorAt(i, fc[Math.floor(r() * 4)]); } fl.name = "flowers"; noInk(fl); world.add(fl); }
  // fences (posts + 3 wires) both sides, telephone poles + sagging wires on the left
  { const pg: THREE.BufferGeometry[] = [], wg: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1]) for (let z = 40; z > -175; z -= 3.2) { if (side > 0 && z < 10 && z > -6) continue; const x = side * 8.6, y = groundY(x, z); pg.push(post(0.06, 1.3).translate(x, y + 0.6, z));
      const z2 = z - 3.2, y2 = groundY(x, z2); for (const h of [0.45, 0.8, 1.12]) { const a = new THREE.Vector3(x, y + h, z), b = new THREE.Vector3(x, y2 + h, z2); const c = new THREE.CylinderGeometry(0.008, 0.008, a.distanceTo(b), 3); c.rotateX(Math.PI / 2); c.lookAt(b.clone().sub(a)); c.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); wg.push(c); } }
    const posts = new THREE.Mesh(mergeGeometries(pg), mat("#7a5a3c", 0.9)); posts.name = "fence"; posts.castShadow = posts.receiveShadow = true; world.add(posts);
    const wires = new THREE.Mesh(mergeGeometries(wg), mat("#8a8e96", 0.5, 0.5)); noInk(wires); world.add(wires);
    const poles: THREE.BufferGeometry[] = [], lines: THREE.BufferGeometry[] = [];
    for (let z = 34; z > -200; z -= 34) { const x = -10.5, y = groundY(x, z); poles.push(post(0.16, 9.5).translate(x, y + 4.6, z)); const arm = new THREE.BoxGeometry(2.2, 0.14, 0.14); arm.translate(x, y + 8.8, z); poles.push(arm);
      const z2 = z - 34, y2 = groundY(x, z2); if (z2 < -200) continue; for (const dx of [-0.9, 0, 0.9]) { const pts: THREE.Vector3[] = []; for (let k = 0; k <= 16; k++) { const u = k / 16; pts.push(new THREE.Vector3(x + dx, y + 8.95 + (y2 - y) * u - Math.sin(u * Math.PI) * 0.9, z + (z2 - z) * u)); } lines.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.018, 3)); } }
    const pm = new THREE.Mesh(mergeGeometries(poles), mat("#6b5036", 0.9)); pm.name = "telephone poles"; pm.castShadow = true; world.add(pm); const lm = new THREE.Mesh(mergeGeometries(lines), mat("#2a2a30", 0.6)); noInk(lm); world.add(lm); }
  // trees: the big oak over the road at the bottom + roadside and field trees
  const oak = tree(world, -8.8, -3.5, 1.65, 3); oak.name = "tree (oak)";
  const apples: THREE.Mesh[] = []; for (let k = 0; k < 14; k++) { const a = k * 2.3; apples.push(mesh(new THREE.SphereGeometry(0.11, 12, 10), mat("#d2302a", 0.35), Math.cos(a) * (2.2 + (k % 3) * 0.6), 5.0 + (k % 4) * 0.5, Math.sin(a) * 2.2, oak)); }
  const treeSpots: [number, number, number][] = [[-14, 30, 1.1], [16, -40, 1.2], [-13, -60, 1.0], [14, -95, 1.0], [-15, -120, 0.9], [-30, 10, 1.3], [32, -20, 1.4], [-40, -70, 1.2], [45, -110, 1.1], [-55, -140, 1.3], [60, 40, 1.5], [-70, 60, 1.4], [28, 46, 1.2], [80, -60, 1.6], [-90, -30, 1.5], [12, -150, 0.9], [-12, -165, 0.9]];
  treeSpots.forEach(([x, z, s], i) => { tree(world, x, z, s, i + 5).name = "tree"; });
  // ---- the farm at the bottom (right side) ----
  const fy = (x: number, z: number) => groundY(x, z);
  const farm = new THREE.Group(); world.add(farm);
  // barn: gable end faces the road (front wall at x = 12), doors at z = -2, sign at z = 2.7
  const barnY = fy(17, -2); const barn = new THREE.Group(); barn.name = "barn"; barn.position.set(17, barnY, -2); farm.add(barn);
  const planks = (rx: number, ry: number) => new THREE.MeshStandardMaterial({ map: rp("planks_diff", rx, ry), normalMap: rp("planks_nor", rx, ry), roughnessMap: rp("planks_rough", rx, ry), color: new THREE.Color(1.55, 0.14, 0.1), normalScale: new THREE.Vector2(1.4, 1.4) });
  const red = planks(0.34, 0.34), trim = mat("#f4f1ea", 0.7);
  const iron = (rx: number, ry: number) => new THREE.MeshStandardMaterial({ map: rp("iron_diff", rx, ry), normalMap: rp("iron_nor", rx, ry), roughnessMap: rp("iron_rough", rx, ry), metalness: 0.55, color: "#c4c8cc" });
  box(barn, 10.4, 1.2, 14.4, mat("#8a8278", 0.9), 0, -0.5, 0, 0.05);
  const bw = extrude(gambrelShape(14, 5.2), 10, red); bw.rotation.y = Math.PI / 2; barn.add(bw);
  for (const s of [-1, 1]) { const a = box(barn, 11.0, 0.12, 3.25, iron(11 / 1.4, 3.25 / 1.4), 0, 6.28, s * 6.15, 0.02); a.rotation.x = s * 0.795; const b = box(barn, 11.0, 0.12, 5.6, iron(11 / 1.4, 5.6 / 1.4), 0, 7.8, s * 2.6, 0.02); b.rotation.x = s * 0.195; }
  box(barn, 11.1, 0.22, 0.4, mat("#9aa0a6", 0.35, 0.7), 0, 8.32, 0, 0.06); // ridge cap
  { const cu = new THREE.Group(); cu.position.set(0, 8.3, 0); barn.add(cu); box(cu, 1.3, 1.1, 1.3, red, 0, 0.55, 0, 0.03); for (const s of [-1, 1]) { box(cu, 0.06, 0.8, 1.0, trim, s * 0.66, 0.55, 0, 0.01); box(cu, 1.0, 0.8, 0.06, trim, 0, 0.55, s * 0.66, 0.01); }
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) box(cu, 0.04, 0.05, 0.9, mat("#3a2a24", 0.8), s * 0.68, 0.25 + k * 0.14, 0, 0.005);
    const pr = mesh(new THREE.ConeGeometry(1.15, 0.9, 4), mat("#9aa0a6", 0.35, 0.7), 0, 1.55, 0, cu); pr.rotation.y = Math.PI / 4; mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6), mat("#2a2a2e", 0.4, 0.6), 0, 2.4, 0, cu);
    const vane = new THREE.Group(); vane.position.y = 2.7; vane.rotation.y = 0.6; cu.add(vane); box(vane, 0.9, 0.03, 0.03, mat("#2a2a2e", 0.4, 0.6), 0, 0, 0, 0.005); const hd = mesh(new THREE.ConeGeometry(0.08, 0.2, 4), mat("#2a2a2e", 0.4, 0.6), 0.5, 0, 0, vane); hd.rotation.z = -Math.PI / 2; box(vane, 0.02, 0.18, 0.2, mat("#2a2a2e", 0.4, 0.6), -0.44, 0.0, 0, 0.005); }
  for (const x of [-2.6, 0, 2.6]) { const wf = box(barn, 1.05, 1.25, 0.1, trim, x, 2.6, -7.03, 0.02); const wgl = mesh(new THREE.PlaneGeometry(0.85, 1.05), new THREE.MeshStandardMaterial({ color: "#26303a", roughness: 0.1, metalness: 0.3 }), x, 2.6, -7.09, barn); wgl.rotation.y = Math.PI; noInk(wgl); box(barn, 0.05, 1.05, 0.04, trim, x, 2.6, -7.1, 0.005); box(barn, 0.85, 0.05, 0.04, trim, x, 2.6, -7.1, 0.005); void wf; }
  box(barn, 1.6, 0.18, 0.18, mat("#5a4030", 0.8), -5.4, 7.55, 0, 0.03); mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.2, 4), mat("#2a2a2e"), -6.05, 6.95, 0, barn); // hay hood beam + rope
  box(barn, 0.12, 4.0, 4.2, planks(1.4, 1.4), -5.03, 2.0, 0, 0.02); for (const s of [-1, 1]) { const x1 = box(barn, 0.14, 0.18, 5.6, trim, -5.1, 2.0, 0, 0.02); x1.rotation.x = s * 0.76; } box(barn, 0.14, 4.2, 0.2, trim, -5.1, 2.1, -2.1, 0.02); box(barn, 0.14, 4.2, 0.2, trim, -5.1, 2.1, 2.1, 0.02); box(barn, 0.14, 0.2, 4.4, trim, -5.1, 4.1, 0, 0.02); box(barn, 0.14, 0.2, 4.4, trim, -5.1, 0.1, 0, 0.02);
  box(barn, 0.12, 1.6, 1.6, planks(0.6, 0.6), -5.03, 6.0, 0, 0.02); box(barn, 0.14, 1.8, 0.14, trim, -5.1, 6.0, -0.85, 0.02); box(barn, 0.14, 1.8, 0.14, trim, -5.1, 6.0, 0.85, 0.02); box(barn, 0.14, 0.14, 1.8, trim, -5.1, 6.9, 0, 0.02);
  for (const s of [-1, 1]) box(barn, 0.2, 5.3, 0.2, trim, -5.1, 2.6, s * 6.95, 0.02);
  // painted on the barn front, above the doors: the channel name (part of the scene, so it can't be cropped out)
  const farmName = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.6), new THREE.MeshStandardMaterial({ map: ctex("gv_farmname", 2048, 280, (q) => { q.clearRect(0, 0, 2048, 280); fitText(q, "barn name", "TheGeocist Farm", 1024, 150, 230, "#f3ede0", 2048, { fam: SERIF, w: 900, margin: 0.03 }); q.globalCompositeOperation = "destination-out"; for (let i = 0; i < 900; i++) { q.fillStyle = `rgba(0,0,0,${0.25 + Math.random() * 0.5})`; q.fillRect(Math.random() * 2048, Math.random() * 280, 2 + Math.random() * 10, 1 + Math.random() * 3); } }), transparent: true, alphaTest: 0.08, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
  farmName.position.set(-5.025, 4.72, -0.2); farmName.rotation.y = -Math.PI / 2; farmName.name = "TheGeocist Farm"; noInk(farmName); barn.add(farmName);
  // the marquee sign stands on its own steel frame in front of the barn: a light-bulb swoosh arrow that shoots UP, a GRAVITY ROAD panel, a hand-painted price board
  // ...hung on a big old tree beside it (wooden beams bolted to the trunk, steel straps round it) with one rustic wooden leg
  { const tx0 = 11.05, tz0 = 4.35, tg = new THREE.Group(); tg.name = "tree (sign)"; tg.position.set(tx0, fy(tx0, tz0) - 0.2, tz0); world.add(tg); const bk = tm(rep(barkT(), 1, 2.5), 0.95);
    mesh(new THREE.CylinderGeometry(0.3, 0.55, 5.6, 14), bk, 0, 2.8, 0, tg);
    for (const [y, rz, rx, l] of [[4.6, 0.75, 0.3, 2.6], [4.9, 0.6, -0.45, 2.4], [3.9, 1.05, 0.05, 2.2], [5.3, 0.25, 0.2, 1.8]] as number[][]) { const br = mesh(new THREE.CylinderGeometry(0.08, 0.2, l, 8), bk, -Math.sin(rz) * l * 0.45, y + Math.cos(rz) * l * 0.4, Math.sin(rx) * l * 0.45, tg); br.rotation.set(rx, 0, rz); }
    const n = 9; for (let k = 0; k < n; k++) { const a = (k / n) * TAU, rr = k === 0 ? 0 : 1.25 + (k % 3) * 0.2; mesh(blob(1.25 + (k % 3) * 0.25, 40 + k), leafMats[k % 4], -1.85 + Math.cos(a) * rr * 0.8, 6.0 + (k % 2) * 0.7 + (k === 0 ? 0.8 : 0), Math.sin(a) * rr, tg); }
    for (const y of [1.95, 3.15]) { const st = mesh(new THREE.TorusGeometry(0.47 - (y - 1.95) * 0.06, 0.025, 6, 24), mat("#8d9297", 0.45, 0.7), 0, y, 0, tg); st.rotation.x = Math.PI / 2; } }
  { const gl = fy(17 - 6.6, 1.0) - barnY, wood = tm(rep(boardsT("#9a6a3e", "signwood"), 1, 1), 0.85);
    for (const y of [1.95, 3.15]) box(barn, 0.09, 0.24, 3.0, wood, -6.55, y, 5.0, 0.01);
    box(barn, 0.16, 3.4 - gl, 0.16, wood, -6.55, (3.4 + gl) / 2, 3.15, 0.01); box(barn, 0.4, 0.06, 0.4, mat("#a9a6a0", 0.9), -6.55, gl + 0.03, 3.15, 0.01); }
  const sign = new THREE.Group(); sign.name = "marquee"; sign.position.set(-6.72, 0.85, 4.6); sign.rotation.y = -Math.PI / 2; barn.add(sign);
  const bulbM = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 0.9) })); sign.userData.bulbs = bulbM; const bulbG = new THREE.SphereGeometry(0.042, 10, 8);
  const C = new THREE.Vector2(0, 1.0), Ro = 1.55, Ri = 1.12, Rm = (Ro + Ri) / 2, a0 = (165 * Math.PI) / 180, a1 = (375 * Math.PI) / 180;
  const band = (r0: number, r1: number) => { const sh = new THREE.Shape(); sh.absarc(C.x, C.y, r1, a0, a1, false); sh.absarc(C.x, C.y, r0, a1, a0, true); sh.closePath(); return sh; };
  const head = (grow: number) => { const sh = new THREE.Shape(), u = new THREE.Vector2(Math.cos(a1), Math.sin(a1)), tg = new THREE.Vector2(-Math.sin(a1), Math.cos(a1));
    const po = C.clone().addScaledVector(u, Ro + 0.3 + grow), pi = C.clone().addScaledVector(u, Ri - 0.3 - grow), tip = C.clone().addScaledVector(u, Rm).addScaledVector(tg, 0.95 + grow * 1.6);
    sh.moveTo(pi.x, pi.y); sh.lineTo(po.x, po.y); sh.lineTo(tip.x, tip.y); sh.closePath(); return sh; };
  const teal = new THREE.MeshPhysicalMaterial({ color: "#16708c", roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 }), cream = mat("#f3e7c9", 0.6), rim = mat("#0f3c4c", 0.5);
  const ex = (sh: THREE.Shape, d: number, m: THREE.Material, z: number) => { const ge = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 48 }); const o = new THREE.Mesh(ge, m); o.position.z = z; o.castShadow = true; sign.add(o); return o; };
  ex(band(Ri, Ro), 0.16, teal, -0.08); ex(head(0), 0.16, teal, -0.08); ex(band(Rm - 0.075, Rm + 0.075), 0.03, cream, 0.1); ex(head(-0.17), 0.03, cream, 0.1);
  let bi = 0; const bulb = (x: number, y: number) => { const b = mesh(bulbG, bulbM[bi++ % 3], x, y, 0.12, sign); noInk(b); };
  for (const rr of [Ro - 0.1, Ri + 0.1]) { const n = Math.round(((a1 - a0) * rr) / 0.17); for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; bulb(C.x + Math.cos(a) * rr, C.y + Math.sin(a) * rr); } }
  { const u = new THREE.Vector2(Math.cos(a1), Math.sin(a1)), tg = new THREE.Vector2(-Math.sin(a1), Math.cos(a1)), po = C.clone().addScaledVector(u, Ro + 0.2), pi = C.clone().addScaledVector(u, Ri - 0.2), tip = C.clone().addScaledVector(u, Rm).addScaledVector(tg, 0.8);
    for (const [A, B] of [[po, tip], [pi, tip]]) for (let k = 0; k <= 5; k++) bulb(A.x + (B.x - A.x) * k / 5, A.y + (B.y - A.y) * k / 5); }
  const panT = ctex("gv_panel", 2048, 880, (q) => { q.fillStyle = "#f3e7c9"; q.fillRect(0, 0, 2048, 880); q.strokeStyle = "#b8241e"; q.lineWidth = 40; q.strokeRect(40, 40, 1968, 800); q.strokeStyle = "#16708c"; q.lineWidth = 10; q.strokeRect(84, 84, 1880, 712);
    fitText(q, "GRAVITY ROAD panel", "GRAVITY", 1024, 330, 360, "#d43a2c", 1880, { fam: SERIF, w: 900, ol: 18, olc: "#5a140e", extrude: [22, "#6a1810"], spacing: 6 });
    fitText(q, "GRAVITY ROAD panel", "★ ROAD ★", 1024, 590, 190, "#16708c", 1880, { fam: SERIF, w: 900, ol: 8, olc: "#0b3442", extrude: [10, "#0b3442"] });
    fitText(q, "GRAVITY ROAD panel", "cars roll UPHILL!", 1024, 730, 96, "#3a2a20", 1880, { fam: SERIF, italic: true, w: 700 }); });
  box(sign, 2.36, 1.06, 0.12, rim, 0, 1.52, -0.02, 0.05); const pn = mesh(new THREE.PlaneGeometry(2.24, 0.963), new THREE.MeshStandardMaterial({ map: panT, roughness: 0.8 }), 0, 1.52, 0.045, sign); noInk(pn); pn.name = "GRAVITY ROAD panel";
  for (let k = 0; k <= 12; k++) { bulb(-1.12 + k * 0.1867, 2.09); }
  for (const s of [-1, 1]) for (const y of [0.4, 1.4]) box(sign, 0.08, 0.08, 0.5, mat("#26262a", 0.4, 0.6), s * 0.9, y, -0.3, 0.01); // wall brackets
  // the hand-painted price board (old planks, painted by hand) + the $20 repaint layer (wiped on by the brush)
  box(sign, 1.34, 0.62, 0.06, mat("#5a4030", 0.8), 0, 0.42, 0.02, 0.02);
  const s10 = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.56), new THREE.MeshStandardMaterial({ map: signT("$10"), roughness: 0.9 })); s10.position.set(0, 0.42, 0.056); noInk(s10); sign.add(s10);
  const s20 = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.56), new THREE.MeshStandardMaterial({ map: signT("$20"), roughness: 0.9, transparent: true })); s20.position.set(0, 0.42, 0.06); noInk(s20); sign.add(s20);
  s20.userData.wipe = { value: 0 };
  (s20.material as THREE.MeshStandardMaterial).onBeforeCompile = (sh) => { sh.uniforms.wipe = s20.userData.wipe;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vU2;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvU2 = uv;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vU2; uniform float wipe;").replace("#include <dithering_fragment>", "#include <dithering_fragment>\nfloat inside = step(0.08, vU2.y) * step(vU2.y, 0.94) * step(0.06, vU2.x) * step(vU2.x, 0.66);\nfloat shown = inside * step(vU2.x, 0.06 + wipe * 0.6);\nif (shown < 0.5) discard;"); };
  // farmhouse (front at x = 17, porch toward the road)
  const hY = fy(23, 16); const house = new THREE.Group(); house.position.set(23, hY, 16); farm.add(house);
  box(house, 8.4, 1.0, 9.4, mat("#8a8278", 0.9), 0, -0.3, 0, 0.05);
  const hw = extrude(gableShape(9, 5.0, 2.8), 8, tm(rep(clapT(), 3, 2), 0.8)); hw.rotation.y = Math.PI / 2; house.add(hw);
  const hr = tm(rep(shingleT("#46505e"), 4, 3), 0.8); for (const s of [-1, 1]) { const rs = box(house, 8.6, 0.2, 5.6, hr, 0, 6.48, s * 2.3, 0.04); rs.rotation.x = s * 0.556; }
  box(house, 0.9, 2.6, 0.9, tm(rep(boardsT("#8a4a3a", "chim"), 1, 1)), 2.0, 7.2, -2.2, 0.03);
  for (const [wz, wy] of [[-2.6, 1.6], [2.6, 1.6], [-2.6, 4.0], [2.6, 4.0], [0, 4.0]] as [number, number][]) { box(house, 0.12, 1.45, 1.05, trim, -4.03, wy, wz, 0.02); const gw = mesh(new THREE.PlaneGeometry(0.85, 1.25), new THREE.MeshStandardMaterial({ color: "#35485f", roughness: 0.15, metalness: 0.3 }), -4.1, wy, wz, house); gw.rotation.y = -Math.PI / 2; noInk(gw); box(house, 0.14, 1.4, 0.06, trim, -4.12, wy, wz, 0.01); box(house, 0.14, 0.06, 0.9, trim, -4.12, wy, wz, 0.01); house.userData["win" + wz + wy] = gw; }
  box(house, 0.12, 2.3, 1.1, mat("#3a5a7a", 0.6), -4.03, 1.15, 0, 0.03);
  box(house, 2.2, 0.25, 9.2, mat("#a8906a", 0.85), -5.1, 0.12, 0, 0.03); for (const z of [-4.4, -1.5, 1.5, 4.4]) box(house, 0.2, 2.8, 0.2, trim, -6.0, 1.5, z, 0.02); const pr = box(house, 2.6, 0.16, 9.6, hr, -5.2, 3.0, 0, 0.03); pr.rotation.z = 0.18;
  const porchLamp = mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.4, 0.8) }), -4.3, 2.4, 0.9, house); noInk(porchLamp);
  // silo, hay bale stack, mailbox, ticket booth, driveway
  const silo = new THREE.Group(); silo.position.set(25, fy(25, -12), -12); farm.add(silo); mesh(new THREE.CylinderGeometry(2.2, 2.2, 11, 24), mat("#c9ccd2", 0.5, 0.5), 0, 5.5, 0, silo); mesh(new THREE.SphereGeometry(2.25, 24, 12, 0, TAU, 0, Math.PI / 2), mat("#9aa0a8", 0.4, 0.6), 0, 11, 0, silo);
  for (let k = 0; k < 6; k++) mesh(new THREE.TorusGeometry(2.24, 0.05, 6, 32).rotateX(Math.PI / 2), mat("#8a8e96", 0.5, 0.5), 0, 1.5 + k * 1.7, 0, silo);
  const baleGeo = new THREE.CylinderGeometry(0.75, 0.75, 1.25, 26).rotateZ(Math.PI / 2); const baleMats = [tm(rep(strawT(), 3, 1), 0.95), tm(spiralT(), 0.95), tm(spiralT(), 0.95)];
  const bale = (x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); world.add(g); const m = new THREE.Mesh(baleGeo, baleMats); m.castShadow = m.receiveShadow = true; g.add(m); for (const dx of [-0.3, 0.3]) mesh(new THREE.TorusGeometry(0.76, 0.012, 4, 30).rotateY(Math.PI / 2), mat("#e8d8a8", 0.8), dx, 0, 0, g); return g; };
  const stack = [bale(7.6, fy(7.6, 4.6) + 0.75, 4.6), bale(7.6, fy(7.6, 6.2) + 0.75, 6.2), bale(7.6, fy(7.6, 5.4) + 2.05, 5.4)];
  subSticker(stack[1], 0.22, "#d9c68a", "#8a6a3a", "bale", 0.64, 0.1, 0.4, Math.PI / 2);
  const rollBales = [bale(30, -50, 0), bale(30, -50, 0)];
  const mail = new THREE.Group(); mail.position.set(5.4, fy(5.4, 11.5), 11.5); world.add(mail); mesh(post(0.06, 1.1), mat("#7a5a3c", 0.9), 0, 0.55, 0, mail); const mb = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 6, 12).rotateX(Math.PI / 2), mat("#8a8e96", 0.4, 0.6)); mb.position.y = 1.2; mb.scale.set(1, 1, 1); mail.add(mb); mb.castShadow = true;
  box(mail, 0.04, 0.24, 0.06, mat("#c8202c", 0.5), 0.22, 1.36, 0.1, 0.01); subSticker(mail, 0.24, "#a8acb4", "#5a5e66", "mail", -0.205, 1.2, 0.05, -Math.PI / 2);
  const booth = new THREE.Group(); booth.name = "ticket booth"; booth.position.set(6.6, fy(6.6, -0.5), -0.5); booth.rotation.y = -Math.PI / 2; world.add(booth); const wd = tm(rep(boardsT("#a8784a", "booth"), 1, 1), 0.85);
  box(booth, 1.6, 1.1, 1.0, wd, 0, 0.55, 0, 0.03); for (const s of [-1, 1]) box(booth, 0.1, 2.2, 0.1, wd, s * 0.75, 1.1, -0.45, 0.02); box(booth, 1.9, 0.12, 1.3, mat("#c8202c", 0.6), 0, 2.25, -0.1, 0.03);
  const tk = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.36), new THREE.MeshStandardMaterial({ map: ctex("gv_tickets", 1024, 307, (q) => { q.fillStyle = "#efe6cf"; q.fillRect(0, 0, 1024, 307); fitText(q, "TICKETS sign", "TICKETS", 512, 160, 210, "#c22a24", 1024, { fam: SERIF, w: 900 }); }), roughness: 0.9 })); tk.position.set(0, 1.92, 0.58); tk.rotation.y = 0; noInk(tk); booth.add(tk);
  subSticker(booth, 0.3, "#b8925e", "#6a4a2a", "booth", 0.55, 0.3, -0.51, Math.PI);
  { const dv = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.6), new THREE.MeshStandardMaterial({ color: "#b9a88a", roughness: 1 })); dv.rotation.x = -Math.PI / 2; dv.position.set(8.4, fy(8.4, -2) + 0.03, -2); dv.receiveShadow = true; noInk(dv); world.add(dv); }
  // GRAVITY ROAD road signs, stop-sign style: red octagon, white border, galvanized post, plaque underneath
  const octT = ctex("gv_gravoct", 1024, 1024, (q) => { const oct = (r: number) => { q.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + (k * Math.PI) / 4; q.lineTo(512 + Math.cos(a) * r, 512 + Math.sin(a) * r); } q.closePath(); };
    q.clearRect(0, 0, 1024, 1024); oct(553); q.fillStyle = "#f6f6f2"; q.fill(); oct(520); q.fillStyle = "#c4141f"; q.fill(); const gr = q.createLinearGradient(0, 0, 1024, 1024); gr.addColorStop(0, "rgba(255,255,255,0.10)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,0,0,0.10)"); oct(520); q.fillStyle = gr; q.fill();
    fitText(q, "roadside sign GRAVITY", "GRAVITY", 512, 420, 250, "#f6f6f2", 1024, { fam: HWY, w: 800, margin: 0.13 }); fitText(q, "roadside sign ROAD", "ROAD", 512, 650, 260, "#f6f6f2", 1024, { fam: HWY, w: 800, margin: 0.2 }); });
  const plaqT = ctex("gv_gravplaque", 1024, 400, (q) => { q.fillStyle = "#f6f6f2"; q.fillRect(0, 0, 1024, 400); q.strokeStyle = "#111"; q.lineWidth = 22; q.strokeRect(26, 26, 972, 348); fitText(q, "roadside plaque 1", "CARS ROLL", 512, 140, 130, "#111", 1024, { fam: HWY, w: 800, margin: 0.1 }); fitText(q, "roadside plaque 2", "UPHILL ↑", 512, 280, 130, "#c4141f", 1024, { fam: HWY, w: 800, margin: 0.1 }); });
  const roadSigns: THREE.Mesh[] = [];
  for (const [x, z, ry] of [[-7.6, -6.0, Math.PI / 2 - 0.3], [5.4, 13.6, -0.3]] as [number, number, number][]) {
    const rs = new THREE.Group(); rs.name = "GRAVITY ROAD road sign"; rs.position.set(x, fy(x, z), z); rs.rotation.y = ry; world.add(rs); const galv = new THREE.MeshStandardMaterial({ color: "#9aa1a8", metalness: 0.8, roughness: 0.4 });
    mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.8, 10), galv, 0, 1.4, -0.05, rs);
    mesh(new THREE.CylinderGeometry(0.5412, 0.5412, 0.02, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), galv, 0, 2.3, 0, rs);
    const fc = mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshPhysicalMaterial({ map: octT, transparent: true, alphaTest: 0.5, roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.3 }), 0, 2.3, 0.012, rs); fc.name = "GRAVITY ROAD stop sign face"; noInk(fc); roadSigns.push(fc);
    box(rs, 0.84, 0.34, 0.015, galv, 0, 1.6, 0, 0.005); const pq = mesh(new THREE.PlaneGeometry(0.82, 0.32), new THREE.MeshStandardMaterial({ map: plaqT, roughness: 0.45 }), 0, 1.6, 0.009, rs); noInk(pq);
    for (const y of [2.62, 1.98, 1.69, 1.51]) mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 8).rotateX(Math.PI / 2), galv, 0, y, 0.02, rs); }
  // green highway sign
  const hwy = new THREE.Group(); hwy.name = "highway sign"; hwy.position.set(6.4, fy(6.4, -26), -26); hwy.rotation.y = -0.25; world.add(hwy);
  const HW = 3.6, HH = 1.6, HY = 3.5, rr = 0.12; const shp = new THREE.Shape(); shp.moveTo(-HW / 2 + rr, -HH / 2); shp.lineTo(HW / 2 - rr, -HH / 2); shp.quadraticCurveTo(HW / 2, -HH / 2, HW / 2, -HH / 2 + rr); shp.lineTo(HW / 2, HH / 2 - rr); shp.quadraticCurveTo(HW / 2, HH / 2, HW / 2 - rr, HH / 2); shp.lineTo(-HW / 2 + rr, HH / 2); shp.quadraticCurveTo(-HW / 2, HH / 2, -HW / 2, HH / 2 - rr); shp.lineTo(-HW / 2, -HH / 2 + rr); shp.quadraticCurveTo(-HW / 2, -HH / 2, -HW / 2 + rr, -HH / 2);
  const galv = mat("#9aa1a8", 0.4, 0.8), alu = mat("#b8bec4", 0.35, 0.85);
  { const bd = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: 0.04, bevelEnabled: false, curveSegments: 8 }), [new THREE.MeshStandardMaterial({ color: "#1f6b3a", roughness: 0.5 }), alu]); bd.position.set(0, HY, 0); bd.castShadow = true; hwy.add(bd); }
  const hfg = new THREE.ShapeGeometry(shp, 8); { const uv = hfg.attributes.uv as THREE.BufferAttribute, ps = hfg.attributes.position as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, (ps.getX(k) + HW / 2) / HW, (ps.getY(k) + HH / 2) / HH); }
  const hp = new THREE.Mesh(hfg, new THREE.MeshPhysicalMaterial({ map: hwyT(), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25 })); hp.name = "GRAVITY HILL face"; hp.position.set(0, HY, 0.042); noInk(hp); hwy.add(hp);
  { const back = mesh(new THREE.PlaneGeometry(HW - 0.1, HH - 0.1), mat("#2a2d31", 0.8), 0, HY, -0.004, hwy); back.rotation.y = Math.PI; noInk(back); }
  for (const sx of [-1.15, 1.15]) { const po = mesh(post(0.05, HY + HH / 2).translate(0, (HY + HH / 2) / 2, 0), galv, sx, 0, -0.08, hwy); po.castShadow = true; mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10), galv, sx, HY + HH / 2 + 0.01, -0.08, hwy);
    for (const dy of [-0.5, 0.5]) { const bo = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 10).rotateX(Math.PI / 2), alu, sx, HY + dy, 0.048, hwy); noInk(bo); box(hwy, 0.16, 0.05, 0.05, galv, sx, HY + dy, -0.035, 0.01); } }
  for (const dy of [-0.5, 0.5]) box(hwy, 3.0, 0.06, 0.03, galv, 0, HY + dy, -0.03, 0.01);
  // vehicles
  const hatch = car(world, "#d4382c");
  const queue = ["#3f7fd0", "#f2f0ea", "#3a9a5a", "#e0a020", "#6a6a74"].map((c) => car(world, c));
  const bs = bus(world);
  const apple = mesh(new THREE.SphereGeometry(0.12, 14, 10), mat("#d2302a", 0.3), 0, -50, 0, world); mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 4), mat("#4a3222"), 0, 0.12, 0, apple);
  // laser level on a tripod (sits on the road at z = 8) + the level beam
  const laser = new THREE.Group(); world.add(laser); for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; const lg = mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.25, 6), mat("#2a2c34", 0.5, 0.4), Math.cos(a) * 0.25, 0.58, Math.sin(a) * 0.25, laser); lg.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22); }
  box(laser, 0.3, 0.26, 0.3, mat("#f2b51c", 0.5), 0, 1.3, 0, 0.04); const lens = mesh(new THREE.CircleGeometry(0.06, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.3, 0.2) }), 0, 1.3, -0.16, laser); lens.rotation.y = Math.PI; noInk(lens);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 6).rotateX(Math.PI / 2).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.25, 0.2) })); beam.position.set(0, 1.3, -0.17); noInk(beam); laser.add(beam);
  const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex("gv_dot", 128, 128, (q) => { const gr = q.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, "rgba(255,240,230,1)"); gr.addColorStop(0.25, "rgba(255,60,40,0.9)"); gr.addColorStop(1, "rgba(255,30,20,0)"); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); }), color: new THREE.Color(2.5, 1, 1), depthWrite: false })); laser.add(dot);
  // coffee: mug, pour stream, trickle ribbon (positions set per frame)
  const mug = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.16, 16), mat("#f4f1ea", 0.35), 0, 0, 0, mug); mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 12), mat("#f4f1ea", 0.35), 0.085, 0, 0, mug);
  const coffeeM = new THREE.MeshStandardMaterial({ color: "#3a1c0a", roughness: 0.42, metalness: 0.0, envMapIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -2 });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 1, 8).translate(0, -0.5, 0), coffeeM); noInk(stream); world.add(stream);
  const trickleN = 160, trickle = new THREE.Mesh(new THREE.BufferGeometry(), coffeeM); { const tp = new Float32Array(trickleN * 2 * 3); trickle.geometry.setAttribute("position", new THREE.BufferAttribute(tp, 3)); const ix: number[] = []; for (let i = 0; i < trickleN - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } trickle.geometry.setIndex(ix); } noInk(trickle); world.add(trickle);
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.28, 20), coffeeM); puddle.rotation.x = -Math.PI / 2; noInk(puddle); world.add(puddle);
  const brush = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.3, 8), mat("#a8784a", 0.6), 0, 0.12, 0, brush); box(brush, 0.07, 0.07, 0.035, mat("#c9ccd2", 0.4, 0.6), 0, -0.05, 0, 0.01); box(brush, 0.065, 0.08, 0.03, mat("#1f4f9a", 0.6), 0, -0.12, 0, 0.01);
  // bus interior (its own little set far below the map): seats, windows full of bright day, a ceiling, the kids
  const inside = new THREE.Group(); inside.position.set(0, -400, 0); root.add(inside);
  { const wl = mat("#f1f2f0", 0.55), seatM = mat("#3f6e4a", 0.5), fl = mat("#26282c", 0.95), metal = mat("#cdd1d5", 0.35, 0.55), chromeM = mat("#e4e8ec", 0.12, 1.0), rub = mat("#1b1c1f", 0.8);
    box(inside, 2.5, 0.1, 13, fl, 0, 0, -0.5, 0.01); box(inside, 0.62, 0.014, 13, mat("#3b3e44", 0.85), 0, 0.057, -0.5, 0.001); // ribbed floor + aisle mat
    for (let z = -6.5; z < 6; z += 0.5) box(inside, 0.62, 0.01, 0.03, mat("#4a4e56", 0.8), 0, 0.066, z, 0.001);
    // curved white ceiling, chrome ribs, two rows of dome lights
    { const cg = new THREE.CylinderGeometry(1.3, 1.3, 13, 28, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2); cg.scale(1, 0.34, 1); const ce = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: "#f4f5f2", roughness: 0.6, side: THREE.DoubleSide })); ce.position.set(0, 1.98, -0.5); noInk(ce); inside.add(ce);
      for (let z = -6; z <= 6; z += 0.9) { const rb = new THREE.Mesh(new THREE.TorusGeometry(1.29, 0.018, 4, 28, Math.PI), metal); rb.scale.set(1, 0.34, 1); rb.position.set(0, 1.98, z); noInk(rb); inside.add(rb); }
      for (let z = -5; z <= 5; z += 2.2) for (const x of [-0.62, 0.62]) { const dl = mesh(new THREE.BoxGeometry(0.42, 0.03, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.66, 1.5) }), x, 2.33, z, inside); noInk(dl); box(inside, 0.48, 0.02, 0.26, metal, x, 2.345, z, 0.005); } }
    for (const s of [-1, 1]) { box(inside, 0.1, 0.92, 13, metal, s * 1.25, 0.46, -0.5, 0.01); box(inside, 0.12, 0.05, 13, chromeM, s * 1.2, 0.93, -0.5, 0.005); box(inside, 0.1, 0.16, 13, wl, s * 1.25, 1.94, -0.5, 0.01); }
    // the view out of the windows: the real photographed sky over green hills, fences and trees, sliding past as the bus moves
    const skyImg = tx("sky_day")?.image as CanvasImageSource | undefined;
    const view = ctex("gv_busview2", 2048, 320, (q) => { const H = 320, hz = 205; if (skyImg) q.drawImage(skyImg, 0, 0, 2048, hz); else { q.fillStyle = "#9cc4ea"; q.fillRect(0, 0, 2048, hz); }
      const hill = (y0: number, amp: number, f: number, ph: number, c0: string, c1: string) => { q.beginPath(); q.moveTo(0, H); for (let x = 0; x <= 2048; x += 16) q.lineTo(x, y0 - amp * (0.6 * Math.sin((x / 2048) * TAU * f + ph) + 0.4 * Math.sin((x / 2048) * TAU * f * 2.3 + ph * 1.7))); q.lineTo(2048, H); q.closePath(); const gr = q.createLinearGradient(0, y0 - amp, 0, H); gr.addColorStop(0, c0); gr.addColorStop(1, c1); q.fillStyle = gr; q.fill(); };
      hill(hz + 4, 14, 3, 0.4, "#9db890", "#7fa56a"); hill(hz + 22, 16, 4, 1.9, "#6f9f45", "#5c8f37");
      for (let i = 0; i < 26; i++) { const x = (i * 79 + 31 * Math.sin(i * 2.1)) % 2048, y = hz + 18 + 6 * Math.sin(i), r = 9 + (i % 4) * 4; q.fillStyle = "#3d6a2c"; q.beginPath(); q.arc(x, y - r * 0.8, r, 0, TAU); q.arc(x + r * 0.7, y - r * 0.5, r * 0.8, 0, TAU); q.fill(); q.fillStyle = "#4a3324"; q.fillRect(x - 1.5, y - 2, 3, 8); }
      hill(hz + 52, 6, 6, 0.8, "#5e9a37", "#4c8a2c"); q.strokeStyle = "rgba(90,70,50,0.8)"; q.lineWidth = 2; for (let x = 0; x < 2048; x += 34) { q.beginPath(); q.moveTo(x, hz + 58); q.lineTo(x, hz + 74); q.stroke(); } q.beginPath(); q.moveTo(0, hz + 62); q.lineTo(2048, hz + 62); q.stroke();
      const gr = q.createLinearGradient(0, hz + 74, 0, H); gr.addColorStop(0, "#5a9634"); gr.addColorStop(1, "#3f7426"); q.fillStyle = gr; q.fillRect(0, hz + 74, 2048, H - hz - 74); });
    view.wrapS = THREE.RepeatWrapping; inside.userData.view = view;
    for (const s of [-1, 1]) { const wv = new THREE.Mesh(new THREE.PlaneGeometry(13, 0.95), new THREE.MeshBasicMaterial({ map: view, color: new THREE.Color(1.08, 1.08, 1.08) })); wv.position.set(s * 1.22, 1.4, -0.5); wv.rotation.y = -s * Math.PI / 2; noInk(wv); inside.add(wv);
      box(inside, 0.1, 0.05, 13, rub, s * 1.2, 0.95, -0.5, 0.005); box(inside, 0.1, 0.05, 13, rub, s * 1.2, 1.86, -0.5, 0.005); box(inside, 0.08, 0.035, 13, rub, s * 1.2, 1.5, -0.5, 0.005);
      for (let k = 0; k < 10; k++) box(inside, 0.11, 0.95, 0.09, metal, s * 1.2, 1.4, -6.2 + k * 1.42, 0.02); }
    // green vinyl bench seats with rounded tops and chrome grab rails, a barrier in front of row 1
    for (let r = 0; r < 6; r++) for (const s of [-1, 1]) { const z = -3.8 + r * 1.55, x = s * 0.68;
      box(inside, 0.95, 0.16, 0.5, seatM, x, 0.5, z, 0.06); box(inside, 0.95, 0.72, 0.14, seatM, x, 0.94, z + 0.25, 0.05); const top = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.95, 14), seatM, x, 1.3, z + 0.25, inside); top.rotation.z = Math.PI / 2;
      const gb = mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.84, 8), chromeM, x, 1.42, z + 0.25, inside); gb.rotation.z = Math.PI / 2; for (const e of [-0.4, 0.4]) mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 6), chromeM, x + e, 1.38, z + 0.25, inside);
      box(inside, 0.06, 0.42, 0.06, metal, x - s * 0.4, 0.21, z, 0.01); }
    for (const s of [-1, 1]) { box(inside, 0.95, 1.0, 0.06, metal, s * 0.68, 0.55, -4.45, 0.02); const br = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 8), chromeM, s * 0.68, 1.07, -4.45, inside); br.rotation.z = Math.PI / 2; }
    // driver's corner: dash, a big flat school-bus steering wheel, the stop-arm switch panel
    box(inside, 1.0, 0.95, 0.5, mat("#2a2c31", 0.6), -0.55, 0.48, -5.75, 0.04); box(inside, 0.5, 0.06, 0.3, mat("#3a3d44", 0.5), -0.55, 0.98, -5.7, 0.01);
    { const sw = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.028, 10, 36), mat("#141416", 0.45)); sw.position.set(-0.52, 1.1, -5.38); sw.rotation.x = -1.05; inside.add(sw); for (let k = 0; k < 3; k++) { const sp = mesh(new THREE.BoxGeometry(0.24, 0.025, 0.025), mat("#141416", 0.45), 0, 0, 0, sw); sp.position.set(0.12 * Math.cos(k * 2.09), 0.12 * Math.sin(k * 2.09), 0); sp.rotation.z = k * 2.09; }
      const col = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 8), mat("#1e2024", 0.5), -0.52, 0.92, -5.55, inside); col.rotation.x = 0.5; }
    // back wall: emergency door with its window, red EMERGENCY DOOR label, the bus-rules poster
    box(inside, 2.5, 2.4, 0.1, wl, 0, 1.2, 6.05, 0.01); box(inside, 0.95, 1.9, 0.03, metal, -0.35, 1.0, 5.99, 0.005);
    { const bw2 = mesh(new THREE.PlaneGeometry(0.78, 0.55), new THREE.MeshBasicMaterial({ map: view, color: new THREE.Color(1.08, 1.08, 1.08) }), -0.35, 1.45, 5.97, inside); bw2.rotation.y = Math.PI; noInk(bw2);
      const el = mesh(new THREE.PlaneGeometry(0.9, 0.13), new THREE.MeshStandardMaterial({ map: ctex("gv_emerg", 1024, 148, (q) => { q.fillStyle = "#f4f2ec"; q.fillRect(0, 0, 1024, 148); fitText(q, "EMERGENCY DOOR label", "EMERGENCY DOOR", 512, 78, 100, "#c4161c", 1024, { w: 900 }); }), roughness: 0.6 }), -0.35, 2.06, 5.97, inside); el.rotation.y = Math.PI; noInk(el); }
    const pst = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshStandardMaterial({ map: ctex("gv_poster", 256, 180, (q) => { q.fillStyle = "#d8d2c2"; q.fillRect(0, 0, 256, 180); txt(q, "BUS RULES", 128, 30, 30, "#5a5a64"); q.fillStyle = "rgba(80,80,90,0.35)"; for (let l = 0; l < 5; l++) q.fillRect(30, 60 + l * 18, 190 - l * 16, 5); txt(q, "subscribe", 128, 160, 20, "#8a8a92", { w: 600 }); }), roughness: 0.8 }));
    pst.position.set(0.65, 1.6, 5.98); pst.rotation.y = Math.PI; noInk(pst); inside.add(pst);
    const il = new THREE.PointLight("#fff4e0", 7, 14, 1.5); il.position.set(0, 1.95, -1); inside.add(il); const il2 = new THREE.PointLight("#fff4e0", 4, 10, 1.5); il2.position.set(0, 1.95, 4); inside.add(il2); }
  // guard: no NaN normals/positions anywhere (one bad pixel blows up the bloom / lens blur into a white frame)
  let bad = 0;
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const ge = m.geometry as THREE.BufferGeometry;
    for (const nm of ["position", "normal", "uv"]) { const at = ge.getAttribute(nm) as THREE.BufferAttribute | undefined; if (!at) continue; const arr = at.array as Float32Array;
      for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) { arr[i] = nm === "normal" && i % 3 === 1 ? 1 : 0; bad++; }
      if (nm === "normal") for (let i = 0; i < arr.length; i += 3) if (Math.hypot(arr[i], arr[i + 1], arr[i + 2]) < 1e-4) { arr[i] = 0; arr[i + 1] = 1; arr[i + 2] = 0; bad++; }
      at.needsUpdate = true; } });
  if (bad) console.warn("fixed non-finite vertex values:", bad);
  const bsg = bs.g.userData.signs as { sb: THREE.Mesh; oct: THREE.Mesh; lett: THREE.Mesh };
  const signs: { key: string; face: THREE.Object3D; own?: THREE.Object3D; w: number; h: number; show: number; seen: number[] }[] = [
    { key: "GRAVITY HILL highway sign", face: hp, w: 3.6, h: 1.6, show: 43.0, seen: [42.0, 43.0, 44.0] },
    { key: "GRAVITY ROAD stop sign (hook)", face: roadSigns[0], w: 1.0, h: 1.0, show: 0.5, seen: [0.3, 0.8] },
    { key: "GRAVITY ROAD stop sign (farm)", face: roadSigns[1], w: 1.0, h: 1.0, show: 7.5, seen: [7.0, 56.5] },
    { key: "GRAVITY ROAD marquee (barn sign)", face: pn, own: sign, w: 3.6, h: 4.4, show: 21.0, seen: [20.0, 21.5, 50.5, 58.5, 60.0] },
    { key: "price board $10", face: s10, own: sign, w: 1.26, h: 0.56, show: 22.5, seen: [21.5, 22.5, 53.4, 59.5] },
    { key: "price board $20", face: s20, own: sign, w: 1.26, h: 0.56, show: 59.5, seen: [54.6, 59.5] },
    { key: "SCHOOL BUS sign", face: bsg.sb, w: 1.15, h: 0.216, show: 24.0, seen: [23.5, 25.0] },
    { key: "bus side lettering", face: bsg.lett, w: 4.6, h: 0.29, show: 24.0, seen: [23.5, 25.0, 28.0] },
    { key: "STOP arm", face: bsg.oct, w: 0.62, h: 0.62, show: 24.0, seen: [24.0, 25.0] },
    { key: "TICKETS sign", face: tk, w: 1.2, h: 0.36, show: 18.0, seen: [17.5, 18.5, 19.5] },
  ];
  return { signs, world, terrain, oak, apples, apple, barn, sign, s10, s20, house, porchLamp, stack, rollBales, mail, booth, hwy, hatch, queue, bus: bs.g, seats: bs.seats, laser, beam, dot, mug, stream, trickle, trickleN, puddle, brush, inside };
};
