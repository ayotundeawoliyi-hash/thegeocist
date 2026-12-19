// The Japan pointing world: three sets placed far apart (only the current one shown), lit per shot by a named rig.
// update(id, f, cam, scene) poses everything for shot `id` at frame f (a pure function of id + f, so the outgoing shot
// of a dissolve can be re-rendered): camera, light, the moving cab and train, dials and boards, the flat 2D cast
// (mouths move only on quoted lines) and 2D effect sprites.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CardPool, Put, Act, CAST2, headOf } from "../yahoo/cast2d";
import { skyDome } from "../yahoo/town";
import { FONT } from "../yahoo/logos";
import "./cast";
import { buildCab, buildStation, buildLab, Cab, Station, Lab, ST } from "./sets";
import { SHOTS, EV, FPS, ORIGIN, SetId, Light, V3, camAt, clamp01, smooth, easeOut, QUOTES, M, HEAD, cabZ, trainFront } from "./story";

const hh = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** blink: 0 open, 1 closed for ~3 frames every 1.3-3 s */
const blinkAt = (t: number, s: number) => { const f = Math.round(t * FPS); let b = Math.round(-50 * hh(s, 1)); for (let n = 0; b <= f && n < 400; n++) { const k = f - b; if (k >= 0 && k < 4) return [0.6, 1, 1, 0.5][k]; b += Math.round(40 + 50 * hh(s * 13 + n, 2)); } return 0; };
/** talking mouth: open / half / closed every ~3 frames */
const chatter = (t: number, s: number) => { const n = Math.floor(t * 9.5 + s * 3.1); return [2, 1, 2, 0, 1, 2, 1, 0][Math.floor(hh(n, s + 5) * 8)]; };
/** eye glances: hold a direction ~1-2 s, then flick */
const glance = (t: number, s: number) => { const g = Math.floor(t / (0.9 + hh(s, 6) * 0.9) + hh(s, 7)); return [0, -1.0, 0.5, 1.0, -0.5, 0.8, -0.8][Math.floor(hh(g, s + 8) * 7)]; };

// ---------------- 2D effect sprites ----------------
type Fx = { key: string; draw: (g: CanvasRenderingContext2D, w: number, h: number) => void; px?: number; p: V3; size: number; rot?: number; op?: number };
class FxPool {
  root = new THREE.Group(); private cache = new Map<string, THREE.CanvasTexture>(); private meshes: THREE.Mesh[] = [];
  private tex(r: Fx) {
    let t = this.cache.get(r.key);
    if (!t) { const n = r.px ?? 256, c = document.createElement("canvas"); c.width = c.height = n; r.draw(c.getContext("2d")!, n, n); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.cache.set(r.key, t); }
    return t;
  }
  sync(reqs: Fx[], cam: THREE.Camera) {
    let i = 0;
    for (const r of reqs) {
      while (this.meshes.length <= i) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.frustumCulled = false; m.renderOrder = 6; this.root.add(m); this.meshes.push(m); }
      const m = this.meshes[i++], mat = m.material as THREE.MeshBasicMaterial; m.visible = true;
      mat.map = this.tex(r); mat.opacity = r.op ?? 1; mat.needsUpdate = true;
      m.position.set(...r.p); m.quaternion.copy(cam.quaternion); m.rotateZ(r.rot ?? 0); m.scale.setScalar(r.size);
    }
    for (; i < this.meshes.length; i++) this.meshes[i].visible = false;
  }
}
const star = (col = "#ffd23a") => (g: CanvasRenderingContext2D, w: number) => { g.translate(w / 2, w / 2); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? w * 0.2 : w * 0.46; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = w * 0.05; g.strokeStyle = "#7a4a08"; g.stroke(); };
const spark = (g: CanvasRenderingContext2D, w: number) => { g.translate(w / 2, w / 2); const gr = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); gr.addColorStop(0, "rgba(255,250,220,1)"); gr.addColorStop(0.25, "rgba(255,230,150,0.6)"); gr.addColorStop(1, "rgba(255,200,100,0)"); g.fillStyle = gr; g.fillRect(-w / 2, -w / 2, w, w);
  g.fillStyle = "#fffbe6"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? w * 0.06 : w * 0.42; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); };
const ring = (g: CanvasRenderingContext2D, w: number) => { g.translate(w / 2, w / 2); g.strokeStyle = "#ffffff"; g.lineCap = "round"; g.lineWidth = w * 0.06; for (const r of [0.2, 0.32, 0.44]) { g.beginPath(); g.arc(0, 0, w * r, -0.6, 0.6); g.stroke(); g.beginPath(); g.arc(0, 0, w * r, Math.PI - 0.6, Math.PI + 0.6); g.stroke(); } };
const bang = (txt: string, col: string) => (g: CanvasRenderingContext2D, w: number) => { g.font = FONT(900, w * (txt.length > 4 ? 0.26 : 0.5)); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = w * 0.07; g.strokeStyle = "#16161c"; g.strokeText(txt, w / 2, w / 2); g.fillStyle = col; g.fillText(txt, w / 2, w / 2); };
const puff = (g: CanvasRenderingContext2D, w: number) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.6, "rgba(245,245,245,0.6)"); gr.addColorStop(1, "rgba(240,240,240,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); };
const mote = (g: CanvasRenderingContext2D, w: number) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,240,210,0.9)"); gr.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); };

const sweat = (g: CanvasRenderingContext2D, w: number) => { g.translate(w / 2, w / 2); g.beginPath(); g.moveTo(0, -w * 0.4); g.bezierCurveTo(w * 0.28, -w * 0.05, w * 0.3, w * 0.38, 0, w * 0.4); g.bezierCurveTo(-w * 0.3, w * 0.38, -w * 0.28, -w * 0.05, 0, -w * 0.4); g.fillStyle = "#8fd3ff"; g.fill(); g.lineWidth = w * 0.06; g.strokeStyle = "#16161c"; g.stroke(); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(-w * 0.08, w * 0.12, w * 0.05, w * 0.1, 0.3, 0, 7); g.fill(); };
const ghost = (g: CanvasRenderingContext2D, w: number) => { g.translate(w / 2, w / 2); g.beginPath(); g.moveTo(-w * 0.3, w * 0.38); g.lineTo(-w * 0.3, -w * 0.05); g.arc(0, -w * 0.05, w * 0.3, Math.PI, 0); g.lineTo(w * 0.3, w * 0.38);
  for (let i = 0; i < 4; i++) g.quadraticCurveTo(w * (0.3 - 0.15 * i - 0.075), w * (i % 2 ? 0.46 : 0.3), w * (0.3 - 0.15 * (i + 1)), w * 0.38); g.closePath(); g.fillStyle = "#f6f8ff"; g.fill(); g.lineWidth = w * 0.04; g.strokeStyle = "#16161c"; g.stroke();
  g.fillStyle = "#16161c"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * w * 0.1, -w * 0.06, w * 0.045, w * 0.07, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(0, w * 0.1, w * 0.06, w * 0.08, 0, 0, 7); g.fill(); };
/** the brain: pink, folded, a pilot's cap; asleep (Zzz) or wide awake */
const brain = (awake: boolean) => (g: CanvasRenderingContext2D, w: number) => {
  g.translate(w / 2, w * 0.55); const R = w * 0.34;
  g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = R * (1 + 0.06 * Math.sin(a * 9)); g.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.85); } g.closePath();
  g.fillStyle = "#ff9ec2"; g.fill(); g.lineWidth = w * 0.03; g.strokeStyle = "#16161c"; g.stroke();
  g.strokeStyle = "#d9608e"; g.lineWidth = w * 0.018; g.lineCap = "round"; for (let i = 0; i < 6; i++) { g.beginPath(); const x = -R * 0.8 + i * R * 0.32; g.moveTo(x, -R * 0.5); g.bezierCurveTo(x + R * 0.2, -R * 0.2, x - R * 0.2, R * 0.1, x + R * 0.05, R * 0.45); g.stroke(); }
  // pilot cap
  g.fillStyle = "#24325c"; g.beginPath(); g.moveTo(-R * 0.75, -R * 0.62); g.quadraticCurveTo(0, -R * 1.45, R * 0.75, -R * 0.62); g.closePath(); g.fill(); g.lineWidth = w * 0.025; g.strokeStyle = "#16161c"; g.stroke();
  g.fillStyle = "#16161c"; g.beginPath(); g.ellipse(R * 0.25, -R * 0.6, R * 0.55, R * 0.12, 0, 0, Math.PI); g.fill(); g.fillStyle = "#e3b84a"; g.beginPath(); g.arc(0, -R * 0.92, R * 0.12, 0, 7); g.fill();
  // face
  g.strokeStyle = "#16161c"; g.lineWidth = w * 0.025;
  if (awake) { for (const s of [-1, 1]) { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(s * R * 0.32, -R * 0.05, R * 0.2, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#16161c"; g.beginPath(); g.arc(s * R * 0.32, -R * 0.03, R * 0.08, 0, 7); g.fill(); } g.beginPath(); g.ellipse(0, R * 0.38, R * 0.14, R * 0.12, 0, 0, 7); g.fillStyle = "#7a1a2a"; g.fill(); g.stroke(); }
  else { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * R * 0.32, -R * 0.05, R * 0.14, 0.15, Math.PI - 0.15); g.stroke(); } g.beginPath(); g.arc(0, R * 0.32, R * 0.08, 0, Math.PI); g.stroke(); }
};
/** a round badge with an icon: eye, hand, mouth, ear; ok = a green ring and tick */
const icon = (kind: string, ok: boolean) => (g: CanvasRenderingContext2D, w: number) => {
  g.translate(w / 2, w / 2); const R = w * 0.4;
  g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = w * 0.06; g.strokeStyle = ok ? "#2fbf5a" : "#16161c"; g.stroke();
  g.strokeStyle = "#16161c"; g.fillStyle = "#16161c"; g.lineWidth = w * 0.045; g.lineCap = "round"; g.lineJoin = "round";
  if (kind === "eye") { g.beginPath(); g.moveTo(-R * 0.65, 0); g.quadraticCurveTo(0, -R * 0.6, R * 0.65, 0); g.quadraticCurveTo(0, R * 0.6, -R * 0.65, 0); g.stroke(); g.beginPath(); g.arc(0, 0, R * 0.2, 0, 7); g.fill(); }
  if (kind === "hand") { g.beginPath(); g.moveTo(-R * 0.5, R * 0.1); g.lineTo(R * 0.55, R * 0.1); g.stroke(); g.beginPath(); g.roundRect(-R * 0.55, -R * 0.05, R * 0.6, R * 0.5, R * 0.15); g.fillStyle = "#f4f1ea"; g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, R * 0.08); g.lineTo(R * 0.6, R * 0.08); g.lineWidth = w * 0.07; g.stroke(); }
  if (kind === "mouth") { g.beginPath(); g.ellipse(0, R * 0.05, R * 0.45, R * 0.32, 0, 0, 7); g.fillStyle = "#7a1a2a"; g.fill(); g.stroke(); g.fillStyle = "#ff7a8a"; g.beginPath(); g.ellipse(0, R * 0.22, R * 0.22, R * 0.1, 0, 0, 7); g.fill(); }
  if (kind === "ear") { g.beginPath(); g.moveTo(-R * 0.2, R * 0.5); g.bezierCurveTo(-R * 0.7, -R * 0.1, -R * 0.1, -R * 0.8, R * 0.35, -R * 0.4); g.bezierCurveTo(R * 0.6, -R * 0.1, R * 0.2, R * 0.1, R * 0.1, R * 0.3); g.stroke(); g.beginPath(); g.arc(0, -R * 0.15, R * 0.15, 3.5, 6); g.stroke(); }
  if (ok) { g.translate(R * 0.62, R * 0.62); g.beginPath(); g.arc(0, 0, R * 0.36, 0, 7); g.fillStyle = "#2fbf5a"; g.fill(); g.lineWidth = w * 0.04; g.strokeStyle = "#16161c"; g.stroke(); g.strokeStyle = "#ffffff"; g.lineWidth = w * 0.06; g.beginPath(); g.moveTo(-R * 0.16, 0); g.lineTo(-R * 0.02, R * 0.14); g.lineTo(R * 0.2, -R * 0.14); g.stroke(); }
};

// ---------------- lighting rigs ----------------
type Rig = { sky: [string, string, string]; hemi: [string, string, number]; sun: [string, number]; dir: V3; env: "out" | "in"; envI: number; fog?: [string, number, number]; glow: number; practical: number };
const RIG: Record<Light, Rig> = {
  day: { sky: ["#2f74d6", "#7fb8ee", "#d6ecfa"], hemi: ["#e8f2ff", "#9a9488", 1.15], sun: ["#fff2dc", 3.0], dir: [0.7, 1.0, -0.5], env: "out", envI: 0.85, fog: ["#d6ecfa", 90, 520], glow: 0.45, practical: 0 },
  morning: { sky: ["#3f7fd6", "#a8ccee", "#ffe2bc"], hemi: ["#fff0dc", "#8a8070", 1.1], sun: ["#ffd6a0", 3.2], dir: [0.9, 0.5, -0.7], env: "out", envI: 0.75, fog: ["#f6dcc0", 80, 480], glow: 0.45, practical: 0.1 },
  golden: { sky: ["#3a5fae", "#e8a678", "#ffd8a4"], hemi: ["#ffe2c4", "#6a5a40", 0.85], sun: ["#ffb070", 3.4], dir: [1.0, 0.34, -0.4], env: "out", envI: 0.55, fog: ["#f4c8a0", 70, 420], glow: 0.48, practical: 0.2 },
  blue: { sky: ["#0d1a4e", "#2a4aa8", "#6a8ad8"], hemi: ["#6a84e0", "#2a2a48", 0.7], sun: ["#9ab0ff", 0.7], dir: [-0.5, 1, 0.6], env: "out", envI: 0.3, fog: ["#3a5aa0", 40, 300], glow: 0.55, practical: 1 },
  night: { sky: ["#081650", "#1a3484", "#3a5aa8"], hemi: ["#5a7ae0", "#1c2448", 0.8], sun: ["#a8c0ff", 1.1], dir: [-0.6, 1.0, 0.9], env: "out", envI: 0.3, fog: ["#142250", 40, 260], glow: 0.5, practical: 1 },
  lab: { sky: ["#3778d4", "#86bdf0", "#dcecf8"], hemi: ["#f4f8ff", "#9aa4b0", 1.1], sun: ["#fff4e4", 2.2], dir: [0.5, 1.0, 0.8], env: "in", envI: 0.6, glow: 0.45, practical: 0 },
};

export class World {
  root = new THREE.Group();
  cards = new CardPool(); fx = new FxPool();
  sky: THREE.Mesh; hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight; fog = new THREE.Fog("#dcecf8", 60, 420);
  cab: Cab; station: Station; lab: Lab;
  sets: Record<SetId, THREE.Group>;
  private envs: Partial<Record<"out" | "in", THREE.Texture>> = {};
  constructor() {
    const R = this.root;
    this.sky = skyDome("#3778d4", "#86bdf0", "#dcecf8"); this.sky.layers.set(0); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#e8f2ff", "#8a9a6a", 1.0); R.add(this.hemi);
    this.sun = new THREE.DirectionalLight("#fff2dc", 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.025; this.sun.shadow.radius = 3; R.add(this.sun, this.sun.target);
    this.cab = buildCab(); this.station = buildStation(); this.lab = buildLab();
    this.sets = { cab: this.cab.root, station: this.station.root, lab: this.lab.root };
    for (const k of Object.keys(this.sets) as SetId[]) { this.sets[k].position.set(...ORIGIN[k]); R.add(this.sets[k]); }
    R.add(this.cards.root, this.fx.root);
  }
  initEnv(r: THREE.WebGLRenderer) {
    const pm = new THREE.PMREMGenerator(r);
    this.envs.in = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    const sc = new THREE.Scene(); const d = skyDome("#3f86dc", "#9ccaf2", "#eaf4fb"); d.layers.set(0); sc.add(d);
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(800, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#8a8a80" })); gnd.position.y = -2; sc.add(gnd);
    const sunb = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 5) })); sunb.position.set(300, 500, -400); sc.add(sunb);
    this.envs.out = pm.fromScene(sc, 0.02).texture; pm.dispose();
  }
  private light(s: (typeof SHOTS)[number], scene: THREE.Scene, z: number) {
    const L = RIG[s.light], U = (this.sky.material as THREE.ShaderMaterial).uniforms;
    U.top.value.set(L.sky[0]); U.mid.value.set(L.sky[1]); U.hor.value.set(L.sky[2]);
    this.hemi.color.set(L.hemi[0]); this.hemi.groundColor.set(L.hemi[1]); this.hemi.intensity = L.hemi[2];
    this.sun.color.set(L.sun[0]); this.sun.intensity = L.sun[1];
    const Fp = new THREE.Vector3(...s.focus).add(new THREE.Vector3(...ORIGIN[s.set])); Fp.z += z; const d = new THREE.Vector3(...L.dir).normalize();
    this.sun.position.copy(Fp).addScaledVector(d, 120); this.sun.target.position.copy(Fp);
    const R = s.R; Object.assign(this.sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 10, far: 260 }); this.sun.shadow.camera.updateProjectionMatrix();
    scene.environment = this.envs[L.env] ?? null; (scene as unknown as { environmentIntensity: number }).environmentIntensity = L.envI;
    scene.background = null;
    scene.fog = L.fog ? this.fog : null; if (L.fog) { this.fog.color.set(L.fog[0]); this.fog.near = L.fog[1]; this.fog.far = L.fog[2]; }
    this.cards.glow = L.glow;
    const P = L.practical; this.cab.lamp.intensity = 7 * P; this.cab.glowLamp.emissiveIntensity = 0.2 + 2.5 * P;
  }

  // ---------------- per frame ----------------
  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], c = camAt(id, f), z = s.set === "cab" ? cabZ(id, t) : 0;
    cam.layers.enableAll();
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); if (c.roll) cam.rotateZ(c.roll);
    if (cam.fov !== c.fov || cam.far < 1500) { cam.fov = c.fov; cam.far = 1500; cam.near = 0.05; cam.updateProjectionMatrix(); }
    for (const k of Object.keys(this.sets) as SetId[]) this.sets[k].visible = k === s.set;
    this.sky.position.copy(cam.position);
    this.light(s, scene, z);
    this.props(id, t, s.set, z);
    const puts: Put[] = [], fx: Fx[] = [];
    this.stage(id, t, s.set, z, puts, fx);
    for (const [i, u] of puts.entries()) this.life(u, t, i);
    cam.updateMatrixWorld();
    this.cards.sync(puts, cam, 0);
    this.fx.sync(fx, cam);
    this.last = { puts, fx, set: s.set };
    return new THREE.Vector3(...c.look);
  }
  private last: { puts: Put[]; fx: Fx[]; set: SetId } = { puts: [], fx: [], set: "cab" };
  /** framing check for the frame just posed: every head's screen box (fractions of the frame), crops, overlaps,
   *  faces in the caption band, faces hidden by the set, effects over faces, geometry passing through a card */
  qa(cam: THREE.PerspectiveCamera) {
    const flags: string[] = [], heads: { who: string; b: number[]; h: number; vis: boolean }[] = [];
    { this.root.updateMatrixWorld(true); const lp = new THREE.Vector3(); this.sets[this.last.set].traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry || !visibleChainS(m)) return; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); lp.copy(cam.position); m.worldToLocal(lp); if (g.boundingBox!.containsPoint(lp) && g.type === "BoxGeometry") flags.push(`CAM_IN_MESH @${m.getWorldPosition(new THREE.Vector3()).toArray().map((v) => v.toFixed(1)).join(",")}`); }); }
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    const prj = (v: THREE.Vector3) => { const q = v.clone().project(cam); return [(q.x + 1) / 2, (1 - q.y) / 2, q.z]; };
    this.root.updateMatrixWorld(true);
    const setRoot = this.sets[this.last.set], rc = new THREE.Raycaster();
    const visibleChain = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const blocks = (h: THREE.Intersection) => { const m = (h.object as THREE.Mesh).material as THREE.Material & { opacity?: number; transparent?: boolean }; if (!m || Array.isArray(m)) return true; if (m.transparent && (m.opacity ?? 1) < 0.5) return false; if ((m as THREE.MeshBasicMaterial).map && m.transparent && !(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) return false; return visibleChain(h.object); };
    const hidden = (pt: THREE.Vector3) => { const d = pt.distanceTo(cam.position); rc.set(cam.position, pt.clone().sub(cam.position).normalize()); rc.far = d - 0.04; const hits = rc.intersectObject(setRoot, true); return hits.some(blocks); };
    for (const u of this.last.puts) {
      const h = headOf(u), c = new THREE.Vector3(...h.c);
      if (c.clone().sub(cam.position).dot(new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion)) < 0.1) continue;
      const pts = [c, c.clone().addScaledVector(right, h.rx), c.clone().addScaledVector(right, -h.rx), c.clone().addScaledVector(up, h.ry), c.clone().addScaledVector(up, -h.ry)];
      const P = pts.map(prj), xs = P.map((q) => q[0]), ys = P.map((q) => q[1]);
      const b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], hgt = b[3] - b[1];
      const vis = b[2] > 0 && b[0] < 1 && b[3] > 0 && b[1] < 1;
      heads.push({ who: u.who, b, h: hgt, vis });
      if (!vis) continue;
      const cut = Math.max(0, -b[0]) + Math.max(0, b[2] - 1) + Math.max(0, -b[1]) + Math.max(0, b[3] - 1);
      if (cut > 0.002 && (hgt > 0.04 || !/^x\d+$/.test(u.who))) flags.push(`CROP ${u.who} ${(100 * cut / Math.max(1e-3, b[2] - b[0])).toFixed(0)}%`);
      if (hgt > 0.03 && b[3] > 0.665 && b[1] < 0.745 && b[2] > 0.2 && b[0] < 0.8) flags.push(`CAPTION ${u.who}`);
      const occ = pts.filter(hidden).length; if (occ >= 3) heads[heads.length - 1].vis = false; if (occ >= 2 && !/^x\d+$/.test(u.who)) { const d = c.distanceTo(cam.position); rc.set(cam.position, c.clone().sub(cam.position).normalize()); rc.far = d - 0.04; const hit = rc.intersectObject(setRoot, true).find(blocks); const o = hit?.object as THREE.Mesh | undefined;
        flags.push(`HIDDEN ${u.who} ${occ}/5 by ${o ? `${o.type}:${(o.geometry as THREE.BufferGeometry)?.type}@${o.getWorldPosition(new THREE.Vector3()).toArray().map((v) => v.toFixed(1)).join(",")} d${hit!.distance.toFixed(2)}/${d.toFixed(2)}` : "?"}`); }
      // something passing through / right in front of the card at chest + hip height
      for (const dy of [-0.45, -0.75]) { const q = c.clone().add(new THREE.Vector3(0, dy * (h.ry / 0.29), 0)), dir = cam.position.clone().sub(q).normalize(); rc.set(q, dir); rc.far = 0.09; if (rc.intersectObject(setRoot, true).some(blocks)) { flags.push(`CLIP ${u.who} @${dy}`); break; } }
    }
    for (let i = 0; i < heads.length; i++) for (let j = i + 1; j < heads.length; j++) {
      const A = heads[i], B = heads[j]; if (!A.vis || !B.vis || Math.max(A.h, B.h) < 0.02) continue;
      const ix = Math.min(A.b[2], B.b[2]) - Math.max(A.b[0], B.b[0]), iy = Math.min(A.b[3], B.b[3]) - Math.max(A.b[1], B.b[1]);
      if (ix > 0 && iy > 0) { const a = Math.min((A.b[2] - A.b[0]) * A.h, (B.b[2] - B.b[0]) * B.h); if (ix * iy / a > 0.06) flags.push(`OVERLAP ${A.who}/${B.who} ${(100 * ix * iy / a).toFixed(0)}%`); }
    }
    for (const r of this.last.fx) { const q = prj(new THREE.Vector3(...r.p)), d = new THREE.Vector3(...r.p).distanceTo(cam.position), half = (r.size / 2) / (2 * d * Math.tan((cam.fov * Math.PI) / 360));
      for (const A of heads) if (A.vis && A.h > 0.02 && q[0] + half * 0.5625 > A.b[0] && q[0] - half * 0.5625 < A.b[2] && q[1] + half > A.b[1] && q[1] - half < A.b[3]) { flags.push(`FX_ON_FACE ${r.key.slice(0, 12)} ${A.who}`); break; } }
    // nothing hangs right in front of the lens (a bulb, a branch, a string): 7x7 rays, first visible hit closer than 0.6 m
    { let near = 99; const nrc = new THREE.Raycaster(); nrc.far = 0.6;
      for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { nrc.setFromCamera(new THREE.Vector2(-0.95 + (i * 1.9) / 6, -0.95 + (j * 1.9) / 6), cam); const h = nrc.intersectObject(setRoot, true).find((q) => visibleChain(q.object) && blocks(q)); if (h) near = Math.min(near, h.distance); }
      if (near < 0.6) flags.push(`NEAR_LENS ${near.toFixed(2)}m`); }
    // lettering: every sign / screen in view is whole, unblocked, not under a head, clear of the caption band
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), cl = (v: number) => Math.max(0, Math.min(1, v));
    setRoot.traverse((o) => { const m = o as THREE.Mesh, name = o.userData.text as string | undefined; if (!name || !m.isMesh || !visibleChain(m)) return;
      const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox!, P: number[][] = [];
      { const nz = new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld), c = bb.getCenter(new THREE.Vector3()).applyMatrix4(m.matrixWorld); if (nz.dot(cam.position.clone().sub(c)) <= 0) return; }
      for (const X of [bb.min.x, bb.max.x]) for (const Y of [bb.min.y, bb.max.y]) for (const Z of [bb.min.z, bb.max.z]) { const v = new THREE.Vector3(X, Y, Z).applyMatrix4(m.matrixWorld); if (v.clone().sub(cam.position).dot(fwd) < 0.05) return; P.push(prj(v)); }
      const x0 = Math.min(...P.map((q) => q[0])), x1 = Math.max(...P.map((q) => q[0])), y0 = Math.min(...P.map((q) => q[1])), y1 = Math.max(...P.map((q) => q[1]));
      if (Math.max(x1 - x0, y1 - y0) < 0.05) return;
      const ix = cl(x1) - cl(x0), iy = cl(y1) - cl(y0); if (ix <= 0 || iy <= 0) return; const va = ix * iy, frac = va / ((x1 - x0) * (y1 - y0));
      if (frac < 0.97) flags.push(`TEXT_CROP ${name} ${(100 * frac).toFixed(0)}%`);
      const pts = [[0.5, 0.5], [0.2, 0.3], [0.8, 0.3], [0.2, 0.7], [0.8, 0.7]].map(([a, b2]) => new THREE.Vector3(bb.min.x + (bb.max.x - bb.min.x) * a, bb.min.y + (bb.max.y - bb.min.y) * b2, bb.max.z).applyMatrix4(m.matrixWorld)).filter((v) => { const q = prj(v); return q[0] > 0 && q[0] < 1 && q[1] > 0 && q[1] < 1; });
      const occ = pts.filter(hidden).length; if (occ >= 2) flags.push(`TEXT_HIDDEN ${name} ${occ}/${pts.length}`);
      const sx0 = cl(x0), sx1 = cl(x1), sy0 = cl(y0), sy1 = cl(y1), inter = (b: number[]) => Math.max(0, Math.min(sx1, b[2]) - Math.max(sx0, b[0])) * Math.max(0, Math.min(sy1, b[3]) - Math.max(sy0, b[1]));
      for (const A of heads) if (A.vis && A.h > 0.015 && inter(A.b) / va > 0.12 && inter(A.b) / va < 0.9) flags.push(`TEXT_UNDER_HEAD ${name} ${A.who} ${(100 * inter(A.b) / va).toFixed(0)}%`);
      if (inter([0.2, 0.665, 0.8, 0.745]) / va > 0.2) flags.push(`TEXT_CAPTION ${name}`);
    });
    return { heads: heads.filter((h) => h.vis).map((h) => ({ who: h.who, x: +((h.b[0] + h.b[2]) / 2).toFixed(2), y: +((h.b[1] + h.b[3]) / 2).toFixed(2), h: +h.h.toFixed(3) })), flags };
  }
  /** blinks, glances, breathing sway for everyone */
  private life(u: Put, t: number, i: number) {
    const sd = i * 7.3 + u.who.length * 3.1 + Math.round(u.p[0]) * 0.37;
    if (u.a.blink === undefined) u.a.blink = blinkAt(t, sd);
    if (u.a.side) return;
    if (u.a.look === undefined) u.a.look = glance(t, sd);
    const ex = u.a.expr ?? CAST2[u.who].expr, hype = ["laugh", "grin", "yell", "aah", "shock"].includes(ex) ? 1.5 : ["bored", "sad", "cool", "stern"].includes(ex) ? 0.6 : 1;
    u.sq = (u.sq ?? 1) * (1 + 0.014 * hype * Math.sin(t * 3.2 + sd));
    u.roll = (u.roll ?? 0) + 0.022 * hype * Math.sin(t * 1.7 + sd * 1.3);
    if (u.a.talk !== undefined && u.a.talk > 0) { u.a.brow = u.a.talk === 2 ? -1.5 : -0.5; u.a.headTilt = (u.a.headTilt ?? 0) + 3 * Math.sin(t * 5 + sd); }
  }

  // ---------------- props, dials, boards ----------------
  private props(id: number, t: number, set: SetId, z: number) {
    if (set === "cab") {
      const C = this.cab; C.inner.position.z = z;
      const v = id === 14 ? 15 : id === 13 ? 45 : id === 6 ? 60 + 3 * Math.exp(-2 * Math.max(0, t - EV.dial)) * Math.sin(9 * t) : 60;
      const q = Math.round(v * 4) / 4; C.dial.set(`d${q}`, (g, w, h) => dialDraw(g, w, h, q));
      const sec = Math.floor(t) % 60; C.watch.set(`w${sec}`, (g, w, h) => watchDraw(g, w, h, sec));
      C.lever.rotation.x = id === 11 || id === 13 ? -0.5 : -0.25;
      for (const sg of C.signals) { sg.lamps[0].emissiveIntensity = 0; sg.lamps[1].emissiveIntensity = 0; sg.lamps[2].emissiveIntensity = 3.2; }
    }
    if (set === "station") {
      const S = this.station, name = id === 12 ? "SAKURA" : "TOKYO";
      S.nameLive.set(`n${name}`, (g, w, h) => nameDraw(g, w, h, name));
      S.board.set("b", (g, w, h) => boardDraw(g, w, h));
      S.train.position.set(0, 0, trainFront(id, t));
    }
    if (set === "lab") {
      const k = id === 15 ? smooth((t - EV.eighty + 0.1) / 0.6) : 0, k0 = id === 15 ? clamp01((t - EV.mistakes + 0.1) / 0.4) : 0;
      this.lab.chart.set(`c${k0.toFixed(2)}|${k.toFixed(2)}`, (g, w, h) => chartDraw(g, w, h, k0, k));
      this.lab.lamps.forEach((m, i) => (m.emissiveIntensity = Math.floor(t * 2 + i) % 4 === 0 ? 2.5 : 0.25));
    }
  }

  // ---------------- the cast + effects, shot by shot ----------------
  private stage(id: number, t: number, set: SetId, z: number, P: Put[], X: Fx[]) {
    const O: V3 = [ORIGIN[set][0], ORIGIN[set][1], ORIGIN[set][2] + z], SC = 1.38;
    const p = (who: string, a: Act, x: number, zz: number, y = 0, ex: Partial<Put> = {}) => P.push({ ...ex, who, a, p: [x + O[0], y + O[1], zz + O[2]], s: SC * (ex.s ?? 1) });
    const sit = (who: string, a: Act, m: [number, number], seat = 0.34) => p(who, { ...a, sit: true, seat, seatScale: SC }, m[0], m[1]);
    const fx = (r: Fx) => X.push({ ...r, p: [r.p[0] + O[0], r.p[1] + O[1], r.p[2] + O[2]] });
    const after = (t0: number) => t >= t0 - 0.06;
    const talk = (who: string, sd: number) => (QUOTES.some((q) => q.who === who && t >= q.s - 0.03 && t < q.e) ? chatter(t, sd) : 0);
    const walk = (who: string, a: Act, from: [number, number], to: [number, number], t0: number, dur: number, aTo?: Act) => {
      const u = (t - t0) / dur;
      if (u < 0) { p(who, a, from[0], from[1]); return; }
      if (u >= 1) { p(who, aTo ?? a, to[0], to[1]); return; }
      p(who, { expr: (aTo ?? a).expr, side: { phase: Math.floor(((t * 2.1) % 1) * 10) / 10, mode: "march" } }, from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, 0, { dir: [to[0] - from[0], to[1] - from[1]] });
    };
    const pop = (txt: string, col: string, at: V3, t0: number, size = 0.5, dur = 1.0) => { const u = (t - t0) / dur; if (u < 0 || u > 1) return; fx({ key: "bang" + txt + col, draw: bang(txt, col), px: 512, p: [at[0], at[1] + u * 0.12, at[2]], size: size * (u < 0.1 ? 0.6 + 4 * u : 1), op: u > 0.8 ? (1 - u) * 5 : 1 }); };
    const glint = (at: V3, t0: number, size = 0.16) => { const u = (t - t0) / 0.5; if (u < 0 || u > 1) return; fx({ key: "spark", draw: spark, p: at, size: size * Math.sin(u * Math.PI), rot: u * 1.5 }); };
    const drop = (at: V3, t0: number, size = 0.1) => { const u = (t - t0) / 1.1; if (u < 0 || u > 1) return; fx({ key: "sweat", draw: sweat, p: [at[0], at[1] - 0.08 * u, at[2]], size: size * (u < 0.12 ? u / 0.12 : 1), op: u > 0.8 ? (1 - u) * 5 : 1 }); };
    const ringAt = (at: V3, t0: number, size = 0.35) => { const u = (t - t0) / 0.45; if (u < 0 || u > 1) return; fx({ key: "ring", draw: ring, p: at, size: size * (0.6 + 0.6 * u), op: 1 - u }); };
    const pt = (t0: number, d = 0.14) => smooth((t - t0) / d);
    const D = M.drv, Tn = M.trn, hs = HEAD.sit, ho = HEAD.stout;
    const trainer = (a: Act, m: [number, number] = Tn) => p("trainer", { expr: "stern", ...a, talk: talk("trainer", 1) }, m[0], m[1]);
    switch (id) {
      case 1: { // the hook: he snaps a point at the green signal
        sit("rook", { expr: "smile", look: 1 }, D);
        trainer({ arms: "point", armK: pt(0.05), expr: after(EV.smartest) ? "grin" : "yell" });
        ringAt([Tn[0] + 0.55, ho + 0.05, Tn[1] - 0.25], 0.1, 0.4); pop("!", "#ffd23a", [Tn[0] + 0.5, ho + 0.42, Tn[1] - 0.2], 0.12, 0.32, 0.9);
        glint([Tn[0] + 0.05, ho + 0.5, Tn[1] + 0.05], EV.smartest, 0.22);
        break;
      }
      case 2: { // the platform: your first day
        p("rook", { expr: after(EV.first) ? "nervous" : "smile", look: 0.6 }, M.rookP[0], M.rookP[1]);
        p("x3", { expr: "bored", prop: "phone" }, -4.6, -1.2); p("x8", { expr: "smile" }, -5.2, 3.0); p("x12", { expr: "neutral" }, -3.8, 6.5);
        drop([M.rookP[0] + 0.22, HEAD.stand + 0.18, M.rookP[1] + 0.05], EV.first + 0.1, 0.09);
        break;
      }
      case 3: { // he squeezes in; gloves; hat; points
        sit("rook", { expr: after(EV.squeezes + 0.4) ? "nervous" : "smile", look: 1 }, D);
        walk("trainer", { expr: "stern" }, M.trnIn, Tn, EV.squeezes - 0.05, 0.6, { expr: "stern", arms: after(EV.points) ? "point" : undefined, armK: pt(EV.points - 0.05) });
        glint([Tn[0] + 0.33, 0.78, Tn[1] - 0.1], EV.gloves, 0.18); glint([Tn[0] - 0.06, ho + 0.47, Tn[1] - 0.05], EV.hat + 0.05, 0.2);
        break;
      }
      case 4: trainer({ arms: "point", armK: 1, expr: "yell" }); sit("rook", { expr: "nervous", look: 1 }, D); ringAt([Tn[0] + 0.58, ho + 0.06, Tn[1] - 0.25], EV.sig1, 0.3); break;
      case 5: { // nobody answers
        trainer({ arms: "point", armK: 1, expr: "stern" }); sit("rook", { expr: after(EV.you2 - 0.3) ? "nervous" : "bored", look: 1 }, D);
        pop("...", "#ffffff", [(D[0] + Tn[0]) / 2, 1.62, -0.3], EV.nobody + 0.1, 0.4, 1.5);
        break;
      }
      case 6: { // the dial, the watch
        trainer({ arms: "point", armK: after(EV.clock) ? pt(EV.clock - 0.05) : pt(EV.then1 + 0.5), expr: after(EV.speed) && t < EV.speede + 0.2 || after(EV.ontime) ? "yell" : "stern" }, [0.25, -0.55]);
        sit("rook", { expr: "nervous", look: 1 }, D);
        glint([-0.65, 0.84, -1.26], EV.speed + 0.1, 0.16); glint([-0.12, 0.74, -0.92], EV.ontime + 0.05, 0.12);
        break;
      }
      case 7: break; // the platform ahead, no cast in frame
      case 8: trainer({ arms: "point", armK: pt(EV.clear - 0.05), expr: "yell" }, Tn); sit("rook", { expr: "nervous", look: 1 }, D); break;
      case 9: { // is he okay?
        sit("rook", { expr: after(EV.okay - 0.1) ? "nervous" : "bored", look: 1 }, D); trainer({ arms: "point", armK: 1, expr: "stern" });
        drop([D[0] + 0.2, hs + 0.2, D[1] + 0.05], EV.thinking + 0.25, 0.08);
        break;
      }
      case 10: { // everyone does it: you laugh in the window, the conductor, the guard and the ghost
        const F0 = trainFront(10, t);
        p("rook", { expr: after(EV.notice) ? "shock" : "laugh", look: -0.6 }, -0.75, F0 + 1.3);
        p("cond", { arms: "point", armK: 1, expr: "stern" }, M.cond[0], M.cond[1], 0, { flip: true });
        p("guard", { arms: "point", armK: 1, expr: after(EV.ghost - 0.2) ? "shock" : "stern" }, M.guard[0], M.guard[1], 0, { flip: true });
        p("x1", { expr: "bored" }, -4.6, 8); p("x5", { expr: "smile", prop: "phone" }, -5.1, 20); p("x9", { expr: "neutral" }, -4.2, 33);
        if (after(EV.ghost - 0.05)) fx({ key: "ghost", draw: ghost, p: [0.3, 0.9 + 0.08 * Math.sin(t * 5), -34], size: 1.2 * easeOut((t - EV.ghost + 0.05) / 0.25), op: 1 });
        pop("BOO", "#ffffff", [0.9, 2.1, -34], EV.ghost + 0.1, 0.6, 0.9);
        break;
      }
      case 11: { // he hands you the controls; you just look; way cooler
        walk("trainer", { expr: "smile", arms: "point", armK: 1 }, Tn, M.trnBack, EV.hands - 0.1, 0.5, { expr: "smile", arms: "cross" });
        const cool = after(EV.cooler - 0.1);
        sit(cool ? "rookCool" : "rook", { expr: cool ? "cool" : after(EV.dont) ? "smile_closed" : "smile", look: cool ? 0 : after(EV.look) ? -1 : 0 }, D);
        if (cool) for (let i = 0; i < 3; i++) glint([D[0] - 0.16 + i * 0.16, hs + 0.08 + (i % 2) * 0.1, D[1] + 0.1], EV.cooler + i * 0.12, 0.16);
        break;
      }
      case 12: { // the next station: you sail past the stop marker
        const F0 = trainFront(12, t);
        p("rookCool", { expr: "cool" }, -0.75, F0 + 1.3);
        const shocked = after(EV.two - 0.2);
        for (let i = 0; i < 6; i++) p("x" + ((i * 5 + 2) % 24), { expr: shocked ? (["shock", "aah", "dazed"] as const)[i % 3] : "neutral", look: -1 }, -0.8, F0 + 23 + i * 3.1);
        for (let i = 0; i < 4; i++) p("x" + ((i * 7 + 4) % 24), { expr: after(EV.roll - 0.3) ? "shock" : "bored", arms: after(EV.roll - 0.2) && i % 2 === 0 ? "up" : undefined }, -3.6 - (i % 2) * 0.9, -4 + i * 3.2);
        break;
      }
      case 13: { // you looked right at it
        const k = after(EV.didnt - 0.1);
        sit(k ? "rook" : "rookCool", { expr: k ? "dazed" : after(EV.looked) ? "shock" : "cool" }, D);
        drop([D[0] + 0.2, hs + 0.2, D[1] + 0.05], EV.looked + 0.1, 0.09);
        if (k) { const u = (t - EV.didnt + 0.1) / 0.6; if (u < 1) fx({ key: "sunnies", draw: bang("B)", "#16161c"), px: 256, p: [D[0] + 0.25, hs + 0.1 - 0.6 * u * u, D[1] + 0.1], size: 0.14, rot: u * 4, op: 1 - u }); }
        break;
      }
      case 14: { // night: the autopilot brain; point, say, hear; everything agrees
        const woke = after(EV.point);
        sit("rook", { expr: woke ? (after(EV.agree) ? "grin" : "yell") : "dazed", arms: woke ? "point" : undefined, armK: pt(EV.point - 0.05) }, D);
        const bx = D[0] + 0.02, by = hs + 0.52, bz = D[1] + 0.05;
        fx({ key: woke ? "brainA" : "brainZ", draw: brain(woke), px: 512, p: [bx, by + (woke ? 0.03 * Math.sin(t * 8) : 0.02 * Math.sin(t * 2)), bz], size: 0.4 * (woke ? 1 + 0.15 * Math.exp(-8 * (t - EV.point)) : 1) });
        if (!woke) { pop("Zzz", "#cfe8ff", [bx + 0.28, by + 0.22, bz], EV.see - 0.1, 0.22, 2.2); pop("AUTOPILOT", "#ffd23a", [bx, by - 0.26, bz + 0.05], EV.autopilot - 0.1, 0.36, 1.3); }
        if (woke) ringAt([bx, by, bz], EV.point, 0.6);
        const ic: [string, number, number, number][] = [["eye", EV.eyes, -0.34, 0.2], ["hand", EV.handsE, 0.34, 0.2], ["mouth", EV.mouth, -0.36, -0.14], ["ear", EV.ears, 0.36, -0.14]];
        const ok = after(EV.agree);
        for (const [k, t0, dx, dy] of ic) if (after(t0 - 0.05)) fx({ key: `ic${k}${ok}`, draw: icon(k, ok), px: 256, p: [bx + dx, by + dy, bz + 0.02], size: 0.2 * (t - t0 < 0.15 ? 0.6 + 2.7 * (t - t0) : 1) });
        if (ok) pop("OK!", "#3ad06b", [bx, by + 0.3, bz + 0.05], EV.agree + 0.05, 0.32, 1.2);
        break;
      }
      case 15: { // the lab
        p("res1", { prop: "clipboard", expr: after(EV.eighty) ? "laugh" : "smile", look: -0.6 }, M.res1[0], M.res1[1]);
        p("res2", { prop: "clipboard", expr: after(EV.eighty) ? "grin" : "smile_closed", look: -1 }, M.res2[0], M.res2[1]);
        p("cond", { arms: "point", armK: 0.7 + 0.3 * Math.abs(Math.sin(t * 2.2)), expr: "yell" }, M.subj[0], M.subj[1], 0, { flip: true });
        if (after(EV.eighty)) for (let i = 0; i < 4; i++) glint([0.6 - 0.9 + i * 0.6, 2.5 + (i % 2) * 0.3, -3.3], EV.eighty + 0.1 + i * 0.1, 0.28);
        break;
      }
      case 16: { // the next morning: you point at the signal
        sit("rook", { expr: after(EV.point2) ? "yell" : "smile", arms: after(EV.point2 - 0.1) ? "point" : undefined, armK: pt(EV.point2 - 0.1) }, D);
        p("trainer", { expr: "smile_closed", arms: "cross" }, M.trnBack[0], M.trnBack[1]);
        ringAt([D[0] + 0.6, hs + 0.08, D[1] - 0.2], EV.point2, 0.32);
        break;
      }
      case 17: sit("rook", { expr: "yell", arms: "point", armK: 1, talk: talk("rook", 2) }, D); p("trainer", { expr: "smile_closed", arms: "cross" }, M.trnBack[0], M.trnBack[1]); break;
      case 18: { // a tourist films the weird guy yelling at things
        const F0 = trainFront(18, t);
        p("rook", { arms: "point", armK: 1, expr: "yell", talk: t > EV.yelling - 0.1 ? chatter(t, 4) : 0 }, -0.75, F0 + 1.3);
        p("tourist", { prop: "phoneShow", expr: after(EV.weird) ? "laugh" : "grin", look: 0.8 }, M.tourist[0], M.tourist[1]);
        p("x6", { expr: "bored" }, -4.8, -10.5); p("x14", { expr: "smile", prop: "phone" }, -5.4, -19);
        if (after(EV.films)) { const on = Math.floor(t * 2) % 2 === 0; if (on) fx({ key: "rec", draw: bang("REC", "#ff3b2f"), px: 256, p: [M.tourist[0] + 0.1, HEAD.stand + 0.42, M.tourist[1] + 0.1], size: 0.2 }); }
        if (after(EV.yelling)) for (let i = 0; i < 3; i++) glint([-0.6 + i * 0.25, 1.75 + (i % 2) * 0.15, F0 + 0.6], EV.yelling + i * 0.15, 0.2);
        break;
      }
    }
    void ST; void easeOut;
  }
}
const visibleChainS = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const ring2 = ring; void ring2;
function dialDraw(g: CanvasRenderingContext2D, w: number, h: number, v: number) {
  const cx = w / 2, cy = h / 2, R = w * 0.46;
  g.fillStyle = "#f8f6ef"; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  const ang = (s: number) => Math.PI * 0.75 + (s / 120) * Math.PI * 1.5;
  g.strokeStyle = "#e23d3d"; g.lineWidth = 18; g.beginPath(); g.arc(cx, cy, R * 0.86, ang(95), ang(120)); g.stroke();
  g.strokeStyle = "#16161c"; g.fillStyle = "#16161c";
  for (let s = 0; s <= 120; s += 5) { const a = ang(s), l = s % 20 === 0 ? 34 : 16; g.lineWidth = s % 20 === 0 ? 7 : 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6)); g.lineTo(cx + Math.cos(a) * (R - 6 - l), cy + Math.sin(a) * (R - 6 - l)); g.stroke();
    if (s % 20 === 0) { g.font = FONT(900, s === 60 ? 58 : 44); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = s === 60 ? "#e23d3d" : "#16161c"; g.fillText(String(s), cx + Math.cos(a) * (R - 82), cy + Math.sin(a) * (R - 82)); } }
  g.font = FONT(800, 30); g.fillStyle = "#5a6270"; g.textAlign = "center"; g.fillText("km/h", cx, cy + R * 0.42);
  const a = ang(v); g.strokeStyle = "#ff6a1a"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.moveTo(cx - Math.cos(a) * 30, cy - Math.sin(a) * 30); g.lineTo(cx + Math.cos(a) * (R - 40), cy + Math.sin(a) * (R - 40)); g.stroke();
  g.fillStyle = "#16161c"; g.beginPath(); g.arc(cx, cy, 22, 0, 7); g.fill();
}
function watchDraw(g: CanvasRenderingContext2D, w: number, h: number, sec: number) {
  const cx = w / 2, cy = h / 2, R = w * 0.48;
  g.fillStyle = "#fbf4dc"; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.fillStyle = "#16161c"; g.font = FONT(800, 30); g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; g.fillText(String(i), cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78); }
  const hand = (a: number, l: number, wd: number, c: string) => { g.strokeStyle = c; g.lineWidth = wd; g.lineCap = "round"; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - Math.PI / 2) * l, cy + Math.sin(a - Math.PI / 2) * l); g.stroke(); };
  hand(((8 + sec / 3600) / 12) * Math.PI * 2, R * 0.45, 9, "#16161c"); hand((sec / 3600) * Math.PI * 2, R * 0.68, 6, "#16161c"); hand((sec / 60) * Math.PI * 2, R * 0.72, 3, "#e23d3d");
  g.fillStyle = "#16161c"; g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.fill();
}
function nameDraw(g: CanvasRenderingContext2D, w: number, h: number, name: string) {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = "#2fae5a"; g.fillRect(0, h * 0.72, w, h * 0.12);
  g.font = FONT(900, 120); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#16161c"; g.fillText(name, w / 2, h * 0.38);
  g.font = FONT(800, 34); g.fillStyle = "#4a5260"; g.textAlign = "left"; g.fillText("< UENO", 24, h * 0.93); g.textAlign = "right"; g.fillText("KANDA >", w - 24, h * 0.93);
}
function boardDraw(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = "#0b0d12"; g.fillRect(0, 0, w, h); g.font = FONT(800, 34); g.textBaseline = "middle";
  const rows = [["08:00", "LOCAL", "#3ad06b"], ["08:04", "RAPID", "#ff8a3a"], ["08:07", "LOCAL", "#3ad06b"]];
  rows.forEach((r, i) => { const y = 50 + i * 75; g.textAlign = "left"; g.fillStyle = "#ffb03a"; g.fillText(r[0], 24, y); g.fillStyle = r[2]; g.fillText(r[1], 180, y); g.fillStyle = "#f4f1ea"; g.fillText("SAKURA", 330, y); });
}
function chartDraw(g: CanvasRenderingContext2D, w: number, h: number, k0: number, k: number) {
  g.fillStyle = "#f8fafc"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c8d0d8"; g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(80, 90 + i * 120); g.lineTo(w - 40, 90 + i * 120); g.stroke(); }
  g.font = FONT(900, 64); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#16161c"; g.fillText("MISTAKES", w / 2, 60);
  const base = h - 110, full = base - 140, bh = (v: number) => full * v;
  const v1 = k0, v2 = k0 * (1 - 0.85 * k);
  g.fillStyle = "#e23d3d"; g.fillRect(200, base - bh(v1), 230, bh(v1)); g.fillStyle = k > 0 ? "#2fbf5a" : "#e23d3d"; g.fillRect(600, base - bh(v2), 230, bh(v2));
  g.strokeStyle = "#16161c"; g.lineWidth = 6; g.strokeRect(200, base - bh(v1), 230, bh(v1)); g.strokeRect(600, base - bh(v2), 230, bh(v2));
  g.font = FONT(800, 44); g.fillStyle = "#3a4250"; g.fillText("JUST LOOK", 315, base + 50); g.fillText("POINT + CALL", 715, base + 50);
  if (k > 0.3) { g.save(); g.globalAlpha = clamp01((k - 0.3) / 0.3); g.font = FONT(900, 120); g.fillStyle = "#2fbf5a"; g.strokeStyle = "#16161c"; g.lineWidth = 10; g.strokeText("-85%", 715, base - bh(v2) - 110); g.fillText("-85%", 715, base - bh(v2) - 110); g.restore(); }
}
