// Shadow practice for the Rick's Clips look: three small sets, each matched to a reference frame, so shadows can be
// tuned side by side with the originals before they go into a short.
//   road   - sunlit roadside ("The Instinct That Makes You Crash"): soft figure shadows and contact pools, a tree's
//            dappled shadow on the asphalt, long fence-post shadows, the dark pool under a car.
//   bench  - three people on a bench, their silhouettes on the quilted wall behind (the user's space-toilet frame).
//   office - green block wall with a hard yellow window patch of sun (the office short), a figure's shadow inside it.
import * as THREE from "three";
import { tex, pbr, pbrTex, box, cyl, plane, rng, mesh, T } from "../barings/real";
import { TK, tree } from "../shed/kit";
import { car } from "../yahoo/city";
import { skyDome, cloud } from "../yahoo/town";
import { Cards, Put } from "../pointing/cards";
import { P } from "../pointing/paint";
import { sunShadow, spotShadow } from "../common/softshadow";

type V3 = [number, number, number];
export type Shot = { set: "road" | "bench" | "office"; cam: V3; look: V3; fov: number; cast: Put[] };
export const SHOTS: Shot[] = [
  { set: "road", cam: [-0.6, 1.45, 7.0], look: [-3.2, 1.1, -3], fov: 52, cast: [
    { who: "trainer", pose: "rest", face: "unimpressed", p: [-3.8, 0, 0.6] },
    { who: "tourist", pose: "phone", face: "giggle", p: [-1.6, 0, -2.5], flip: true },
    { who: "rook", pose: "seat_rest", face: "bored", p: [-5.85, 0.0, 0.47] }] },
  { set: "road", cam: [-2.2, 1.3, 4.6], look: [-4.6, 0.9, -0.2], fov: 46, cast: [
    { who: "trainer", pose: "rest", face: "unimpressed", p: [-3.8, 0, 0.6] }] },
  { set: "bench", cam: [100.1, 1.2, 6.6], look: [100.1, 1.1, 0], fov: 42, cast: [
    { who: "rook", pose: "seat_rest", face: "bored", p: [99.25, 0, 0.84] },
    { who: "trainer", pose: "seat_rest", face: "unimpressed", p: [100.1, 0, 0.84] },
    { who: "x01", pose: "seat_rest", face: "content", p: [100.95, 0, 0.84] }] },
  { set: "office", cam: [202.2, 1.4, 3.2], look: [199.0, 1.1, -2.0], fov: 48, cast: [
    { who: "trainer", pose: "rest", face: "smirk", p: [198.4, 0, -1.5] }] },
];

// ---------------- textures ----------------
/** leaf clusters with gaps (white = leaf), for the canopy's shadow only: light comes through the gaps as dapples */
const leafHoles = () => tex("leafholes", 512, 512, (g, w, h, r) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff";
  for (let i = 0; i < 230; i++) { const x = r() * w, y = r() * h, s = 10 + r() * 24;
    for (let k = 0; k < 7; k++) { g.save(); g.translate(x + (r() - 0.5) * s * 1.6, y + (r() - 0.5) * s * 1.6); g.rotate(r() * 6.3); g.beginPath(); g.ellipse(0, 0, s * (0.5 + r() * 0.4), s * (0.25 + r() * 0.2), 0, 0, 7); g.fill(); g.restore(); } }
}).map;
/** tufted, quilted wall padding: diamond cushions, a button at every corner */
const quilt = (base: string) => tex(`quilt|${base}`, 512, 512, (g, w, h) => {
  const c = new THREE.Color(base), s = 128;
  for (let j = -1; j <= 9; j++) for (let i = -1; i <= 4; i++) {
    const x = i * s + (j % 2 ? s / 2 : 0), y = j * s / 2;
    const gr = g.createRadialGradient(x - s * 0.12, y - s * 0.12, s * 0.05, x, y, s * 0.62);
    gr.addColorStop(0, `#${c.clone().multiplyScalar(1.12).getHexString()}`); gr.addColorStop(1, `#${c.clone().multiplyScalar(0.78).getHexString()}`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - s / 2); g.lineTo(x + s / 2, y); g.lineTo(x, y + s / 2); g.lineTo(x - s / 2, y); g.closePath(); g.fill();
    g.strokeStyle = `#${c.clone().multiplyScalar(0.6).getHexString()}`; g.lineWidth = 3; g.stroke();
  }
  for (let j = -1; j <= 9; j++) for (let i = -1; i <= 5; i++) { const x = i * s + (j % 2 ? s / 2 : 0), y = j * s / 2 - s / 2; g.fillStyle = `#${c.clone().multiplyScalar(0.5).getHexString()}`; g.beginPath(); g.arc(x, y + s / 2, 6, 0, 7); g.fill(); }
}, (g, w, h) => {
  const s = 128;
  for (let j = -1; j <= 9; j++) for (let i = -1; i <= 4; i++) { const x = i * s + (j % 2 ? s / 2 : 0), y = j * s / 2;
    const gr = g.createRadialGradient(x, y, 0, x, y, s * 0.55); gr.addColorStop(0, "#f0f0f0"); gr.addColorStop(1, "#303030");
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - s / 2); g.lineTo(x + s / 2, y); g.lineTo(x, y + s / 2); g.lineTo(x - s / 2, y); g.closePath(); g.fill(); }
}, 3.5);
/** painted concrete blocks (the office short's green wall) */
const blocks = (base: string) => tex(`blocks|${base}`, 512, 512, (g, w, h, r) => {
  g.fillStyle = new THREE.Color(base).multiplyScalar(0.82).getStyle(); g.fillRect(0, 0, w, h);
  for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const c = new THREE.Color(base).multiplyScalar(0.95 + r() * 0.1); g.fillStyle = c.getStyle(); g.fillRect(i * 256 + (j % 2) * 128 + 5, j * 128 + 5, 246, 118); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.06)"; g.fillRect(r() * w, r() * h, 2, 2); }
}, (g) => { g.fillStyle = "#c0c0c0"; for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) g.fillRect(i * 256 + (j % 2) * 128 + 6, j * 128 + 6, 244, 116); }, 3);
const asphalt = () => tex("lab-asphalt", 1024, 1024, (g, w, h, r) => {
  g.fillStyle = "#9c9ba4"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70000; i++) { const v = r(); g.fillStyle = v < 0.45 ? "rgba(60,58,70,0.35)" : v < 0.85 ? "rgba(200,196,206,0.35)" : "rgba(150,130,120,0.4)"; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); }
  for (let i = 0; i < 6; i++) { g.strokeStyle = "rgba(60,60,72,0.18)"; g.lineWidth = 2 + r() * 2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 90; y += 20 + r() * 50; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(70,70,82,0.18)"; g.beginPath(); g.ellipse(r() * w, r() * h, 60 + r() * 140, 30 + r() * 60, r() * 3, 0, 7); g.fill(); }
}, (g, w, h, r) => { for (let i = 0; i < 70000; i++) { g.fillStyle = r() < 0.5 ? "#606060" : "#a8a8a8"; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); } }, 1.6);
/** sunlit verge grass, measured from the reference (lit ~ (151,193,66)): yellow-green blades with real blue in them */
const grass = () => tex("lab-grass", 1024, 1024, (g, w, h, r) => {
  g.fillStyle = "#8cb848"; g.fillRect(0, 0, w, h);
  const cols = ["#7aa83c", "#9cc456", "#b4d064", "#6c9a38", "#a8c85a", "#c6d87a", "#5f8c34"];
  for (let i = 0; i < 70000; i++) { const x = r() * w, y = r() * h, l = 4 + r() * 9, a = -Math.PI / 2 + (r() - 0.5) * 0.8;
    g.strokeStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.5 + r() * 0.5; g.lineWidth = 1 + r() * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; g.fillStyle = r() < 0.5 ? "#f4e04a" : "#f6f4ea"; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
}, (g, w, h, r) => { for (let i = 0; i < 70000; i++) { g.strokeStyle = r() < 0.5 ? "#505050" : "#b0b0b0"; g.lineWidth = 1.2; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 4 - r() * 8); g.stroke(); } }, 2);
const stripes = (a: string, b: string) => tex(`chk|${a}|${b}`, 128, 128, (g) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 16, j * 16, 16, 16); } }).map;

// ---------------- sets ----------------
function lawnChair(p: THREE.Object3D, x: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const al = pbr("#c9ced6", { rough: 0.3, metal: 0.8 }), web = new THREE.MeshStandardMaterial({ map: stripes("#2f9e6e", "#e9f3ee"), roughness: 0.8, side: THREE.DoubleSide });
  for (const sx of [-0.27, 0.27]) { cyl(g, 0.015, 0.015, 0.32, al, sx, 0, 0.18, 8); cyl(g, 0.015, 0.015, 0.32, al, sx, 0, -0.26, 8); box(g, 0.03, 0.03, 0.46, al, sx, 0.5, -0.05); }
  const seat = box(g, 0.56, 0.02, 0.46, web, 0, 0.3, -0.05); seat.rotation.x = -0.08;
  const back = box(g, 0.56, 0.6, 0.02, web, 0, 0.32, -0.26); back.rotation.x = -0.22;
  return g;
}
function buildRoad(R: THREE.Group, bark: THREE.Material[]) {
  const grassM = pbrTex(grass(), 24, 24, { rough: 0.95, nScale: 0.8 }); plane(R, 120, 120, grassM, 0, 0, 0, 0, -Math.PI / 2);
  const asph = pbrTex(asphalt(), 2, 30, { rough: 0.8 }); plane(R, 7.4, 120, asph, 0, 0.01, 0, 0, -Math.PI / 2);
  const grav = pbrTex(TK.gravel(), 1, 40, { rough: 0.95, tint: "#d8d0c4" }); for (const x of [-4.4, 4.4]) plane(R, 1.6, 120, grav, x, 0.008, 0, 0, -Math.PI / 2);
  const paint = (col: string, x: number, w: number) => plane(R, w, 120, pbr(col, { rough: 0.6 }), x, 0.014, 0, 0, -Math.PI / 2);
  paint("#f2c21c", -0.09, 0.11); paint("#f2c21c", 0.09, 0.11); paint("#f4f2ea", -3.45, 0.14); paint("#f4f2ea", 3.45, 0.14);
  // farm fence: wooden posts and three wires
  const post = pbr("#6d5640", { rough: 0.9 }), wire = pbr("#585858", { rough: 0.4, metal: 0.6 });
  for (let z = -40; z <= 12; z += 2.8) cyl(R, 0.05, 0.06, 1.25, post, -8.2, 0, z, 8);
  for (const y of [0.55, 0.85, 1.15]) { const w = mesh(new THREE.CylinderGeometry(0.006, 0.006, 52, 4), wire); w.rotation.x = Math.PI / 2; w.position.set(-8.2, y, -14); R.add(w); }
  // a big roadside tree: its canopy casts dapples through gaps in the leaves (shadow only)
  const H = 11, t = tree(R, -6.6, -8.5, H, 7, ["#3f7a22", "#8cc03e"]);
  t.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if ((m.geometry as THREE.BufferGeometry).type === "IcosahedronGeometry") m.castShadow = false; else bark.push(m.material as THREE.Material); });
  t.add(canopyShadow(H * 0.3, H * 0.66));
  const c = car("#2f6fd0"); c.scale.setScalar(2.3); c.position.set(1.8, 0, -9); c.rotation.y = Math.PI / 2; c.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } }); R.add(c);
  lawnChair(R, -6.0, 0.3, 0.75);
  const sky = skyDome("#3a85e0", "#7fbaf0", "#d8ecfa"); R.add(sky);
  const r = rng(3); for (let i = 0; i < 7; i++) { const cl = cloud(11 + i, 26 + r() * 20); cl.position.set(-160 + i * 55, 70 + r() * 50, -330 - r() * 80); R.add(cl); }
}
/** an invisible leaf shell that throws a dappled canopy shadow: one surface (its back faces render into the shadow
 *  map), leaf clusters with gaps, so roughly half the sunlight comes through in soft spots */
export function canopyShadow(R: number, cy: number, sq = 0.8) {
  const holes = rep2(leafHoles(), Math.max(1, R / 1.6));
  // the leaf gaps must sit on the mesh material itself: three copies its alphaMap/alphaTest onto the depth material
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 4), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, alphaMap: holes, alphaTest: 0.5 }));
  m.scale.set(1.05, sq, 1.05); m.position.y = cy; m.castShadow = true; m.receiveShadow = false; m.renderOrder = -5;
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  return m;
}
const rep2 = (t: THREE.Texture, n: number) => { const c = t.clone(); c.repeat.set(n, n); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };
function buildBench(R: THREE.Group) {
  R.position.x = 100;
  plane(R, 6, 3.2, pbrTex(quilt("#8fb1bd"), 4, 2.2, { rough: 0.8, nScale: 1.4 }), 0, 1.6, 0);
  plane(R, 6, 6, pbrTex(P.tiles("#c3ccd6", "#7f8a96", 4), 3, 3, { rough: 0.45 }), 0, 0, 3, 0, -Math.PI / 2);
  for (const x of [-3, 3]) plane(R, 6, 3.2, pbr("#7f9aa6", { rough: 0.8 }), x, 1.6, 3, x < 0 ? Math.PI / 2 : -Math.PI / 2);
  plane(R, 6, 6, pbr("#c9d3dc", { rough: 0.9 }), 0, 3.2, 3, 0, Math.PI / 2);
  const wood = pbrTex(T.wood("#b0794a"), 2, 1, { rough: 0.55 });
  box(R, 3.4, 0.07, 0.46, wood, 0, 0.26, 0.5, 0.02); for (const x of [-1.5, 1.5]) box(R, 0.08, 0.26, 0.4, pbr("#6f7880", { rough: 0.4, metal: 0.6 }), x, 0, 0.5);
  // a sign and a screen on the wall: the shadows have to fall across real things
  box(R, 0.9, 0.34, 0.03, pbr("#e8e2d0", { rough: 0.6 }), -1.9, 2.25, 0.02);
  box(R, 0.8, 0.5, 0.05, pbr("#20242c", { rough: 0.3 }), 1.85, 1.9, 0.03);
}
function buildOffice(R: THREE.Group) {
  R.position.x = 200;
  const wall = pbrTex(blocks("#86c98a"), 3, 1.6, { rough: 0.85, nScale: 1.2 });
  plane(R, 7, 3.2, wall, 0, 1.6, -2.4);
  // left wall with a window opening (the sun comes through it)
  const lw = (w: number, h: number, z: number, y: number) => { const m = plane(R, w, h, pbrTex(blocks("#86c98a"), w / 2.3, h / 2, { rough: 0.85 }), -3.0, y, z, Math.PI / 2); m.castShadow = true; return m; };
  lw(1.2, 3.2, -1.8, 1.6); lw(4.5, 3.2, 2.25, 1.6); lw(1.2, 1.1, -0.6, 0.55); lw(1.2, 0.9, -0.6, 2.75);
  // thick reveals so the window throws a clean frame
  for (const [y, h] of [[1.1, 0.06], [2.34, 0.06]] as const) { const b = box(R, 0.25, h, 1.2, pbr("#f2f2ee", { rough: 0.6 }), -3.0, y, -0.6); b.castShadow = true; }
  const mull = box(R, 0.06, 1.3, 0.06, pbr("#f2f2ee", { rough: 0.6 }), -3.0, 1.1, -0.6); mull.castShadow = true;
  plane(R, 7, 7, pbrTex(T.carpet("#2a54c8"), 6, 6, { rough: 0.95 }), 0, 0, 1, 0, -Math.PI / 2);
  plane(R, 7, 7, pbrTex(T.ceiling(), 5, 5, { rough: 0.9 }), 0, 3.2, 1, 0, Math.PI / 2);
  // a desk with a drawer unit, a clock
  const top = pbr("#dfe3e8", { rough: 0.5 }); box(R, 1.6, 0.05, 0.75, top, 1.6, 0.74, -1.85, 0.015);
  box(R, 0.45, 0.72, 0.7, pbr("#c3c9d1", { rough: 0.5 }), 2.15, 0, -1.85, 0.01); for (const x of [0.86]) box(R, 0.05, 0.74, 0.7, pbr("#b0b6bf", { rough: 0.4, metal: 0.5 }), x, 0, -1.85);
  R.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  const clock = cyl(R, 0.26, 0.26, 0.06, pbr("#d43a32", { rough: 0.4 }), 0.6, 2.25, -2.38, 28); clock.rotation.x = Math.PI / 2; clock.position.set(0.6, 2.4, -2.36);
  const face = cyl(R, 0.22, 0.22, 0.065, pbr("#f8f6f0", { rough: 0.6 }), 0.6, 2.4, -2.35, 28); face.rotation.x = Math.PI / 2; face.position.set(0.6, 2.4, -2.35);
}

export class Lab {
  root = new THREE.Group(); cards = new Cards();
  sets: Record<Shot["set"], THREE.Group> = { road: new THREE.Group(), bench: new THREE.Group(), office: new THREE.Group() };
  hemi = new THREE.HemisphereLight("#bcd6ff", "#7a8a5a", 1.0);
  sun = new THREE.DirectionalLight("#fff1d6", 3.2);
  key = new THREE.SpotLight("#ffe7c4", 60, 14, 0.62, 0.55, 2);
  constructor() {
    const bark: THREE.Material[] = [];
    buildRoad(this.sets.road, bark); buildBench(this.sets.bench); buildOffice(this.sets.office);
    for (const g of Object.values(this.sets)) this.root.add(g);
    this.root.add(this.hemi, this.sun, this.sun.target, this.key, this.key.target, this.cards.root);
    this.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.card && m.receiveShadow === false && !(m.material as THREE.Material & { isShaderMaterial?: boolean }).isShaderMaterial) m.receiveShadow = true; });
  }
  show(i: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = SHOTS[i];
    for (const [k, g] of Object.entries(this.sets)) g.visible = k === s.set;
    cam.position.set(...s.cam); cam.fov = s.fov; cam.lookAt(...s.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const look = new THREE.Vector3(...s.look);
    this.key.visible = false; this.sun.visible = true;
    if (s.set === "road") {
      scene.background = new THREE.Color("#9ccaf2");
      this.hemi.color.set("#a9c6ff"); this.hemi.groundColor.set("#6f8a4a"); this.hemi.intensity = 0.6;
      this.sun.color.set("#fff0d2"); this.sun.intensity = 2.6; scene.environmentIntensity = 0.2;
      this.sun.target.position.copy(look); this.sun.position.copy(look).add(new THREE.Vector3(-17, 21, -19));
      sunShadow(this.sun, { R: 13, size: 0.45, map: 4096, near: 1, far: 80 });
    } else if (s.set === "office") {
      scene.background = new THREE.Color("#203050");
      this.hemi.color.set("#cfe0ff"); this.hemi.groundColor.set("#55607a"); this.hemi.intensity = 0.9; scene.environmentIntensity = 0.35;
      this.sun.color.set("#ffcf1a"); this.sun.intensity = 16.0; // so hot it clips to yellow on the green paint, like the reference
      const d = new THREE.Vector3(1.6, -0.55, -1.2).normalize(), wc = new THREE.Vector3(197, 1.7, -0.6);
      this.sun.target.position.copy(wc).addScaledVector(d, 2); this.sun.position.copy(wc).addScaledVector(d, -14);
      sunShadow(this.sun, { R: 5, size: 0.35, near: 1, far: 40 });
    } else {
      scene.background = new THREE.Color("#2a3440");
      this.sun.visible = false; this.key.visible = true;
      this.hemi.color.set("#b5c8e8"); this.hemi.groundColor.set("#5a5a66"); this.hemi.intensity = 0.6; scene.environmentIntensity = 0.25;
      this.key.position.set(103.4, 1.35, 2.6); this.key.target.position.set(99.6, 1.05, 0);
      spotShadow(this.key, 5, 2048, 0.5, 20);
    }
    const dir = s.set === "bench" ? this.key.target.position.clone().sub(this.key.position).normalize() : this.sun.target.position.clone().sub(this.sun.position).normalize();
    this.cards.sun = dir;
    this.cards.sync(s.cast, cam);
    this.root.updateMatrixWorld(true);
  }
}
