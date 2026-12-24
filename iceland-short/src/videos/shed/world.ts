// The Shed world: three sets placed far apart (only the current one shown), lit per shot by a named rig (day, the
// shed's inside, high street day, golden hour, dusk, blue hour, night). update(id, f, cam, scene) poses everything for
// shot `id` at frame f (a pure function of id + f, so the outgoing shot of a dissolve can be re-rendered): camera,
// light, live boards and screens, props, the flat 2D cast (mouths move only on quoted lines) and 2D effect sprites.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CardPool, Put, Act, CAST2, headOf } from "../yahoo/cast2d";
import { skyDome } from "../yahoo/town";
import { FONT } from "../yahoo/logos";
import "./cast";
import { buildGarden, buildInside, Garden, Inside, SHED, POLE } from "./garden";
import { buildHighStreet, Street } from "./street";
import { SHOTS, EV, FPS, ORIGIN, SetId, Light, V3, camAt, clamp01, smooth, easeOut, boardY, QUOTES, M, HEAD, passerX } from "./story";
import { SEAT, TABLE_H } from "./kit";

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

// ---------------- lighting rigs ----------------
type Rig = { sky: [string, string, string]; hemi: [string, string, number]; sun: [string, number]; dir: V3; env: "out" | "in"; envI: number; fog?: [string, number, number];
  glow: number; tint: string; cloud: [string, number]; practical: number; moon?: boolean };
const RIG: Record<Light, Rig> = {
  day: { sky: ["#3778d4", "#86bdf0", "#dcecf8"], hemi: ["#e8f2ff", "#8a9a6a", 1.05], sun: ["#fff2dc", 3.1], dir: [0.55, 1.0, 1.0], env: "out", envI: 0.8, fog: ["#dcecf8", 60, 420], glow: 0.42, tint: "#ffffff", cloud: ["#ffffff", 0.95], practical: 0 },
  inside: { sky: ["#3778d4", "#86bdf0", "#dcecf8"], hemi: ["#fff0dc", "#8a6a4a", 0.75], sun: ["#fff0d0", 3.0], dir: [1, 0.75, 0.15], env: "in", envI: 0.5, glow: 0.45, tint: "#ffffff", cloud: ["#ffffff", 0], practical: 0 },
  street: { sky: ["#3778d4", "#86bdf0", "#dcecf8"], hemi: ["#e4f0ff", "#b8ae9c", 1.0], sun: ["#fff0dc", 3.0], dir: [0.6, 1.0, 1.1], env: "out", envI: 0.75, fog: ["#dcecf8", 70, 420], glow: 0.42, tint: "#ffffff", cloud: ["#ffffff", 0.9], practical: 0 },
  golden: { sky: ["#3a5fae", "#e8a678", "#ffd8a4"], hemi: ["#ffe2c4", "#6a5a40", 0.8], sun: ["#ffb070", 3.4], dir: [1.0, 0.36, 0.75], env: "out", envI: 0.55, fog: ["#f4c8a0", 60, 380], glow: 0.45, tint: "#ffd8b8", cloud: ["#ffc8a0", 0.85], practical: 0.15 },
  dusk: { sky: ["#2a3f86", "#c87a9a", "#f4a878"], hemi: ["#d0b8e4", "#5a5058", 1.1], sun: ["#ffa070", 2.5], dir: [1, 0.22, 0.4], env: "out", envI: 0.45, fog: ["#d89a98", 50, 320], glow: 0.5, tint: "#c8a8d0", cloud: ["#f0a8a8", 0.7], practical: 0.2 },
  blue: { sky: ["#0d1a4e", "#2a4aa8", "#6a8ad8"], hemi: ["#6a84e0", "#2a2a48", 0.7], sun: ["#9ab0ff", 0.7], dir: [-0.5, 1, 0.6], env: "out", envI: 0.3, fog: ["#3a5aa0", 40, 260], glow: 0.55, tint: "#6a7ac0", cloud: ["#5a6aa8", 0.3], practical: 1 },
  night: { sky: ["#081650", "#1a3484", "#3a5aa8"], hemi: ["#5a7ae0", "#1c2448", 0.95], sun: ["#a8c0ff", 1.5], dir: [-0.6, 1.0, 0.9], env: "out", envI: 0.35, fog: ["#142250", 30, 200], glow: 0.5, tint: "#2a3a78", cloud: ["#3a4a80", 0.2], practical: 1, moon: true },
};

export class World {
  root = new THREE.Group();
  cards = new CardPool(); fx = new FxPool();
  sky: THREE.Mesh; hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight; fog = new THREE.Fog("#dcecf8", 60, 420);
  garden: Garden; inside: Inside; street: Street;
  sets: Record<SetId, THREE.Group>;
  private envs: Partial<Record<"out" | "in", THREE.Texture>> = {};
  constructor() {
    const R = this.root;
    this.sky = skyDome("#3778d4", "#86bdf0", "#dcecf8"); this.sky.layers.set(0); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#e8f2ff", "#8a9a6a", 1.0); R.add(this.hemi);
    this.sun = new THREE.DirectionalLight("#fff2dc", 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.025; this.sun.shadow.radius = 3; R.add(this.sun, this.sun.target);
    this.garden = buildGarden(); this.inside = buildInside(); this.street = buildHighStreet();
    this.sets = { garden: this.garden.root, inside: this.inside.root, street: this.street.root };
    for (const k of Object.keys(this.sets) as SetId[]) { this.sets[k].position.set(...ORIGIN[k]); R.add(this.sets[k]); }
    R.add(this.cards.root, this.fx.root);
  }
  initEnv(r: THREE.WebGLRenderer) {
    const pm = new THREE.PMREMGenerator(r);
    this.envs.in = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    const sc = new THREE.Scene(); const d = skyDome("#3f86dc", "#9ccaf2", "#eaf4fb"); d.layers.set(0); sc.add(d);
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(800, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#8a9a78" })); gnd.position.y = -2; sc.add(gnd);
    const sunb = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 5) })); sunb.position.set(300, 500, 400); sc.add(sunb);
    this.envs.out = pm.fromScene(sc, 0.02).texture; pm.dispose();
  }

  private light(s: (typeof SHOTS)[number], scene: THREE.Scene) {
    const L = RIG[s.light], U = (this.sky.material as THREE.ShaderMaterial).uniforms;
    U.top.value.set(L.sky[0]); U.mid.value.set(L.sky[1]); U.hor.value.set(L.sky[2]);
    this.hemi.color.set(L.hemi[0]); this.hemi.groundColor.set(L.hemi[1]); this.hemi.intensity = L.hemi[2];
    this.sun.color.set(L.sun[0]); this.sun.intensity = L.sun[1];
    const F = new THREE.Vector3(...s.focus).add(new THREE.Vector3(...ORIGIN[s.set])), d = new THREE.Vector3(...L.dir).normalize();
    this.sun.position.copy(F).addScaledVector(d, 80); this.sun.target.position.copy(F);
    const R = s.R; Object.assign(this.sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 10, far: 200 }); this.sun.shadow.camera.updateProjectionMatrix();
    scene.environment = this.envs[L.env] ?? null; (scene as unknown as { environmentIntensity: number }).environmentIntensity = L.envI;
    scene.background = null;
    scene.fog = L.fog ? this.fog : null; if (L.fog) { this.fog.color.set(L.fog[0]); this.fog.near = L.fog[1]; this.fog.far = L.fog[2]; }
    this.cards.glow = L.glow;
    const G = this.garden;
    G.sky.far.color.set(L.tint); G.sky.near.color.set(L.tint).multiplyScalar(0.92); G.sky.clouds.color.set(L.cloud[0]); G.sky.clouds.opacity = L.cloud[1];
    G.moon.visible = !!L.moon;
    // practical lights: night/blue = on
    const P = L.practical;
    G.lights.shed.intensity = 6 * P; G.lights.table.intensity = 3.2 * P; G.lights.fairyA.intensity = 5 * P; G.lights.fairyB.intensity = 5 * P; G.lights.micro.intensity = 0;
    G.shedWin.emissiveIntensity = 1.6 * P;
    const S = this.street; S.rooms.forEach((l) => (l.intensity = 2 + 14 * P));
    for (const m of S.lamps) { const mm = m.material as THREE.MeshStandardMaterial; mm.emissiveIntensity = 0.4 + 5 * P; }
  }

  // ---------------- per frame ----------------
  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], c = camAt(id, f);
    cam.layers.enableAll();
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); if (c.roll) cam.rotateZ(c.roll);
    if (cam.fov !== c.fov || cam.far < 1500) { cam.fov = c.fov; cam.far = 1500; cam.near = 0.05; cam.updateProjectionMatrix(); }
    for (const k of Object.keys(this.sets) as SetId[]) this.sets[k].visible = k === s.set;
    this.sky.position.copy(cam.position);
    this.light(s, scene);
    this.props(id, t, s.set, s.light);
    const puts: Put[] = [], fx: Fx[] = [];
    this.stage(id, t, s.set, puts, fx);
    for (const [i, u] of puts.entries()) this.life(u, t, i);
    cam.updateMatrixWorld();
    // shot 15: the review phone sits exactly over the middle mate's painted phone, a hair in front of his card
    if (id === 15) { const u = puts.find((q) => q.who === "f2d"); if (u) { const G = this.garden, k = (u.s ?? 1) / 1.38, yaw = Math.atan2(cam.position.x - u.p[0], cam.position.z - u.p[2]);
      G.revPhone.position.set(u.p[0] + Math.cos(yaw) * 0.089 * k + Math.sin(yaw) * 0.03, u.p[1] + 0.584 * k, u.p[2] - Math.sin(yaw) * 0.089 * k + Math.cos(yaw) * 0.03); G.revPhone.rotation.set(-0.42, yaw, 0, "YXZ"); G.revPhone.scale.setScalar(1.22);
      // the screen insert: square on to the phone in his hand, the phone filling the frame, a slow push in
      if (t < EV.proof2 + 0.18) { G.revPhone.updateMatrixWorld(true); const mw = G.revPhone.matrixWorld, ctr = new THREE.Vector3(0.006, -0.004, 0.0055).applyMatrix4(mw); // a hair right: his cardigan buttons stay behind the phone
        const n = new THREE.Vector3(0, 0, 1).transformDirection(mw), up = new THREE.Vector3(0, 1, 0).transformDirection(mw), d = 0.325 - 0.02 * smooth((t - s.a / FPS) / 2.6);
        cam.position.copy(ctr).addScaledVector(n, d); cam.up.copy(up); cam.lookAt(ctr); cam.up.set(0, 1, 0); if (cam.fov !== 36) { cam.fov = 36; cam.updateProjectionMatrix(); } this.sky.position.copy(cam.position); cam.updateMatrixWorld(); } } }
    this.cards.sync(puts, cam, 0);
    this.fx.sync(fx, cam);
    this.last = { puts, fx, set: s.set };
    return new THREE.Vector3(...c.look);
  }
  private last: { puts: Put[]; fx: Fx[]; set: SetId } = { puts: [], fx: [], set: "garden" };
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

  // ---------------- props, boards, screens ----------------
  private props(id: number, t: number, set: SetId, light: Light) {
    const G = this.garden, I = this.inside, S = this.street;
    if (set === "garden") {
      const night = light === "night";
      // fairy lights: on in the hook and the ending, switched on string by string at "he finally opens"
      const k = id === 1 || id >= 18 ? 1 : id === 17 ? clamp01((t - EV.opens + 0.15) / 0.9) : 0;
      G.fairy.set(k, night ? 5 : 3); G.fairy.root.visible = night; // strung up for the opening night only
      if (id === 17) { G.lights.fairyA.intensity *= k; G.lights.fairyB.intensity *= k; G.lights.table.intensity *= k; }
      G.door.rotation.y = id === 17 ? -1.9 * smooth((t - EV.opens + 0.3) / 0.45) : night ? -1.9 : 0; G.winInside.visible = true;
      // ranking pole + board
      const y = id === 1 || id >= 13 ? 14.2 : boardY(t);
      const showPole = id >= 8;
      G.pole.forEach((m, i) => { const top = y - 0.05, base = 0.2; m.position.y = base + (top - base - 2.8) * (i / 4); }); G.mast.visible = showPole;
      G.board.position.set(POLE.x, y + 1.02, POLE.z + 0.02); G.board.rotation.y = -0.25;
      const rk = rankAt(t, id), u = flipU(t, id), last = id === 8 && t > EV.dead - 0.05 && t < EV.ten - 0.15;
      G.boardLive.set(`r${rk[0]}|${rk[1]}|${u.toFixed(2)}|${last}`, (g, w, h) => boardDraw(g, w, h, rk[0], rk[1], u, last));
      G.crank.rotation.x = id === 8 && t > EV.climbs - 0.2 && t < EV.hundred + 0.4 ? t * 9 : 0.4;
      // address board painted over, the appointment sign, the plaque
      G.paint.scale.x = id === 1 ? 0.72 : id < 9 ? 0.001 : id === 9 ? Math.max(0.001, 0.72 * smooth((t - EV.address + 0.1) / 0.75)) : 0.72;
      G.addrPanel.visible = id !== 1 && (id < 9 || (id === 9 && t < EV.address + 0.9));
      G.appt.visible = id === 1 || id > 9 || (id === 9 && t > EV.appointment - 0.25);
      G.appt.rotation.x = id === 9 ? -1.3 * Math.exp(-6 * Math.max(0, t - EV.appointment + 0.25)) * Math.cos(14 * Math.max(0, t - EV.appointment + 0.25)) : 0;
      G.plaque.visible = id === 1 || id > 13 || (id === 13 && t > EV.one - 0.12);
      { const u2 = id === 13 ? clamp01((t - EV.one + 0.12) / 0.22) : 1, sc = id === 13 ? (u2 < 1 ? 0.2 + 1.0 * u2 : 1 + 0.12 * Math.exp(-8 * (t - EV.one - 0.1)) * Math.cos(30 * (t - EV.one))) : 1; G.plaque.scale.setScalar(sc); }
      // the laptop on the garden table in front of him, screen to him: we see its lid (shot 2)
      G.laptop.visible = id === 2; G.laptop.position.set(M.laptop[0], TABLE_H + 0.01, M.laptop[1]); G.laptop.rotation.set(0, Math.PI + 0.12, 0);
      if (id === 2) { const q = Math.floor(t * 10) / 10; G.laptopLive.set(`l${t < EV.restaurant ? q : "done"}`, (g, w, h) => laptopDraw(g, w, h, t)); }
      // the phone on the side table (buzzing in shot 10)
      const buzz = id === 10 && Math.floor(t * 3) % 2 === 0 ? 1 : 0;
      G.phone.visible = id >= 2 && id <= 11; G.phone.position.set(M.side[0] + buzz * 0.004 * Math.sin(t * 120), 0.455, M.side[1]); G.phone.rotation.y = -0.25 + buzz * 0.05 * Math.sin(t * 90);
      if (id === 10) { const n = Math.min(99, 40 + Math.floor((t - SHOTS[9].a / FPS) * 6)); G.phoneLive.set(`p${n}|${buzz}`, (g, w, h) => phoneDraw(g, w, h, n, buzz)); }
      // microwave countdown + ding (shot 17); the hot tray lands on top of it; trays on the table after
      { const left = Math.max(0, Math.ceil(EV.microwave - t)); const done = t >= EV.microwave - 0.03 || id > 17; G.microLive.set(`m${done ? "end" : left}`, (g, w, h) => { g.fillStyle = "#061006"; g.fillRect(0, 0, w, h); g.fillStyle = "#56ff7a"; g.font = FONT(900, h * 0.7); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(done ? "End" : `0:0${Math.min(9, left)}`, w / 2, h * 0.55); });
        G.microDoor.rotation.y = id === 17 && t > EV.microwave + 0.05 ? -1.5 * easeOut((t - EV.microwave - 0.05) / 0.35) : id > 17 ? -1.5 : 0;
        G.lights.micro.intensity = id === 17 && t > EV.serves - 0.5 ? 1.5 : 0; }
      G.micro.visible = night; (G.micro.userData.lead as THREE.Object3D).visible = night;
      G.trays.visible = id >= 18 || id === 1; G.tray.visible = id === 17 && t > EV.microwave + 0.3;
      if (G.tray.visible) G.tray.position.set(M.micro[0] + 0.05, 0.93, M.micro[1] + 0.02);
      G.candle.scale.set(1 + 0.15 * Math.sin(t * 31), 1.7 + 0.25 * Math.sin(t * 23), 1);
      // the review phone (shot 15), held low in front of the middle mate
      G.revPhone.visible = id === 15 && t < EV.proof2 + 0.18; // the screen insert, then the cut to the mates typing
      if (id === 15) G.revLive.set("still", (g, w, h) => reviewsDraw(g, w, h));
      G.sofa.visible = id === 6 || id === 7 || id === 15; G.deckchair.visible = id >= 2 && id <= 16 && id !== 9; G.side.visible = G.deckchair.visible;
      if (id === 9) G.phone.visible = false;
      const tbl = !(id >= 8 && id <= 15); G.table.visible = tbl; G.chairs.forEach((c, i) => (c.visible = tbl && !(id === 2 && i === 1)));
    }
    if (set === "inside") {
      const fl = (t0: number) => { const n = (t - t0) * FPS; return n >= 0 && n < 4 ? [1, 0.7, 0.35, 0.1][Math.floor(n)] : 0; };
      const k = id === 4 ? Math.max(fl(EV.snaps), fl(EV.photos), fl(EV.sponges + 0.05)) : 0;
      (I.flash.material as THREE.MeshBasicMaterial).color.setScalar(1 + 6 * k); I.flashL.intensity = 18 * k;
      I.foam.scale.setScalar(id === 4 ? 0.85 + 0.15 * easeOut((t - EV.dishes) / 0.6) : 1);
      I.sponge.scale.setScalar(1);
      I.crate.visible = id !== 3; I.tripod.visible = id !== 3; I.easel.visible = id !== 3; I.fridge.visible = id === 3; for (const c of I.cards) c.visible = id === 3;
      const a5 = SHOTS[4].a / FPS;
      const wr = id < 5 ? [0, 0, 0, 0, 0] : id === 5 ? [(t - a5 + 0.1) / 0.3, (t - EV.moods + 0.12) / 0.25, (t - EV.love + 0.12) / 0.2, (t - EV.comfort + 0.12) / 0.22, (t - EV.contemplation + 0.12) / 0.3].map(clamp01) : [1, 1, 1, 1, 1];
      I.chalk.set(`c${wr.map((v) => v.toFixed(2)).join()}`, (g, w, h) => chalkDraw(g, w, h, wr));
      I.fridgeDoor.rotation.y = 1.75;
    }
    if (set === "street") {
      // neon flicks on at "social proof"; always on in the long take
      const on = id === 16 ? 1 : id === 14 ? (t < EV.social - 0.05 ? 0 : t < EV.social + 0.35 ? [1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1][Math.floor((t - EV.social + 0.05) * 30) % 11] : 1) : 0.15;
      S.neon.emissiveIntensity = 0.15 + 2.6 * on; (S.neonGlow.material as THREE.MeshBasicMaterial).opacity = 0.9 * on;
      // the waiting list unrolls along the pavement
      const L = id === 16 ? 0.3 + 26 * easeOut((t - EV.waiting + 0.15) / 1.6) : 0.3; S.list.scale.x = Math.max(0.01, L); (S.listMat.map as THREE.Texture).repeat.set(L / 3.2, 1);
      S.bus.visible = false;
      for (const m of S.windowsGlow) m.emissiveIntensity = light === "blue" ? 1.1 : 0.32;
    }
    void SHED;
  }

  // ---------------- the cast + effects, shot by shot ----------------
  private stage(id: number, t: number, set: SetId, P: Put[], X: Fx[]) {
    const O = ORIGIN[set], SC = 1.38;
    const p = (who: string, a: Act, x: number, z: number, y = 0, ex: Partial<Put> = {}) => P.push({ ...ex, who, a, p: [x + O[0], y + O[1], z + O[2]], s: SC * (ex.s ?? 1) });
    /** seated on a SEAT-high chair / sofa: soles on the floor, bum on the seat */
    const sit = (who: string, a: Act, m: [number, number], seat = SEAT) => p(who, { ...a, sit: true, seat, seatScale: SC }, m[0], m[1]);
    const fx = (r: Fx) => X.push({ ...r, p: [r.p[0] + O[0], r.p[1] + O[1], r.p[2] + O[2]] });
    const after = (t0: number) => t >= t0 - 0.06;
    /** a mouth that moves only while this character's quoted line is being spoken */
    const talk = (who: string, sd: number) => (QUOTES.some((q) => q.who === who && t >= q.s - 0.03 && t < q.e) ? chatter(t, sd) : 0);
    const walk = (who: string, a: Act, from: [number, number], to: [number, number], t0: number, dur: number, aTo?: Act, seatTo?: number) => {
      const u = (t - t0) / dur;
      if (u < 0) { p(who, a, from[0], from[1]); return; }
      if (u >= 1) { if (seatTo !== undefined) sit(who, aTo ?? a, to, seatTo); else p(who, aTo ?? a, to[0], to[1]); return; }
      p(who, { expr: (aTo ?? a).expr, side: { phase: Math.floor(((t * 2.1) % 1) * 10) / 10, mode: "march" } }, from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, 0, { dir: [to[0] - from[0], to[1] - from[1]] });
    };
    const pop = (txt: string, col: string, at: V3, t0: number, size = 0.5, dur = 1.0) => { const u = (t - t0) / dur; if (u < 0 || u > 1) return; fx({ key: "bang" + txt + col, draw: bang(txt, col), px: 512, p: [at[0], at[1] + u * 0.12, at[2]], size: size * (u < 0.1 ? 0.6 + 4 * u : 1), op: u > 0.8 ? (1 - u) * 5 : 1 }); };
    /** stars rising from a point (a phone), drifting up and out */
    const stars = (at: V3, t0: number, n = 5, spread = 0.35, size = 0.09) => { for (let i = 0; i < n; i++) { const u = (t - t0 - i * 0.08) / 1.2; if (u < 0 || u > 1) continue; fx({ key: "star", draw: star(), p: [at[0] + (hh(i, 3) - 0.5) * spread * (0.4 + u), at[1] + u * 0.5, at[2] + 0.05], size: size * (u < 0.1 ? u * 10 : 1), rot: (hh(i, 5) - 0.5) * 2 + u * 2, op: u > 0.7 ? (1 - u) / 0.3 : 1 }); } };
    /** sparkles twinkling on an ellipse around a sign (never over its lettering); yaw = the sign's facing */
    const sparkRing = (at: V3, t0: number, n: number, rx: number, ry: number, yaw: number, size = 0.3) => { if (t < t0) return; for (let i = 0; i < n; i++) { const u = ((t - t0) * 0.7 + i / n) % 1, a = (i / n) * Math.PI * 2 + hh(i, 4) * 0.5, ex = Math.cos(a) * rx;
      fx({ key: "spark", draw: spark, p: [at[0] + ex * Math.cos(yaw) + 0.12 * Math.sin(yaw), at[1] + Math.sin(a) * ry, at[2] - ex * Math.sin(yaw) + 0.12 * Math.cos(yaw)], size: size * Math.sin(u * Math.PI), op: 1 }); } };
    const sparkles = (at: V3, t0: number, n: number, r: number, size = 0.3) => { for (let i = 0; i < n; i++) { const u = ((t - t0) * 0.7 + i / n) % 1; if (t < t0) continue; fx({ key: "spark", draw: spark, p: [at[0] + (hh(i, 1) - 0.5) * r, at[1] + (hh(i, 2) - 0.5) * r * 0.6, at[2] + 0.1], size: size * Math.sin(u * Math.PI), op: 1 }); } };
    const EXTRA = (i: number) => "x" + (i % 24);
    const hs = HEAD.sit, hst = HEAD.stand;
    switch (id) {
      case 1: { // night: the payoff. The chef at his door, guests at the table, a queue up the lawn
        p("chef", { expr: "cool", arms: "cross", armK: 1 }, M.chefBy[0], M.chefBy[1]); // by his microwave station, clear of the table
        sit("guest", { expr: "laugh" }, M.dinerL); sit("diner", { expr: "grin" }, M.dinerR);
        // the queue snakes from the door out across the lawn, all of it inside the frame
        const qx = [0.45, 1.05, 1.65], qz = [1.95, 2.35, 2.75];
        for (let i = 0; i < 3; i++) p(EXTRA(i * 3 + 1), { expr: (["grin", "smile", "bored", "smile_closed", "whistle"] as const)[i], prop: i % 2 === 0 ? "phone" : null }, qx[i], qz[i]);
        break;
      }
      case 2: { // day: he lives in a tiny shed; lists it online
        sit("guy", { expr: after(EV.restaurant) ? "grin" : after(EV.lists) ? "cool" : "smile", look: after(EV.lists - 0.3) ? 0.8 : undefined }, M.dinerL);
        pop("LISTED!", "#3ad06b", [M.laptop[0] + 0.62, TABLE_H + 0.5, M.laptop[1] + 0.05], EV.restaurant, 0.3, 0.9); // beside him, clear of his face
        break;
      }
      case 3: break;
      case 4: { // shaving foam + sponges, camera flash
        if (t < EV.foam - 0.18) p("guy", { prop: "foamcan", expr: "grin", look: 0.6 }, M.photog[0], M.photog[1]); // off set for the dessert insert
        if (t > EV.dishes && t < EV.foam + 0.4) for (let i = 0; i < 6; i++) { const u = ((t - EV.dishes) * 2.5 + i / 6) % 1; fx({ key: "puff", draw: puff, p: [-1.28 + u * 0.08, 0.66 - u * 0.1, 0.4], size: 0.04 + u * 0.05, op: 1 - u }); }
        for (const t0 of [EV.snaps, EV.photos, EV.sponges + 0.05]) { const u = (t - t0) * FPS; if (u >= 0 && u < 5) fx({ key: "spark", draw: spark, p: [-1.93, 1.09, 0.84], size: 0.4 * (1 - u / 5), op: 1 }); }
        break;
      }
      case 5: p("guy", { prop: "chalk", look: 1, expr: after(EV.contemplation) ? "smile_closed" : after(EV.comfort) ? "wink" : after(EV.love) ? "smile" : "cool" }, M.chalker[0], M.chalker[1]); break;
      case 6: case 7: { // the mates on the sofa post five-star reviews; one isn't sure
        const q = id === 7;
        sit("f1", { prop: "phone", expr: q ? "laugh" : "grin" }, M.sofaL);
        sit("f2", { prop: q ? null : "phone", expr: q ? "nervous" : "smile", talk: talk("f2", 2), look: q ? -0.6 : undefined, arms: q ? "shrug" : undefined, armK: 0.7 }, M.sofaM);
        sit("f3", { prop: "phone", expr: q ? "grin" : "laugh" }, M.sofaR);
        if (!q) {
          p("guy", { arms: after(EV.reviews) ? "up" : "fists", armK: 0.7, expr: "grin" }, M.sofaGuy[0], M.sofaGuy[1]);
          [M.sofaL, M.sofaM, M.sofaR].forEach((m, k) => { const u = (t - EV.fivestar - k * 0.15) * FPS; if (u >= 0 && u < 6) fx({ key: "spark", draw: spark, p: [m[0] + 0.09, 0.6, m[1] + 0.08], size: 0.22 * (1 - u / 6), op: 1 }); pop("★★★★★", "#ffd23a", [m[0], hs + 0.52, m[1]], EV.fivestar + 0.1 + k * 0.15, 0.36, 1.5); });
        }
        break;
      }
      case 8: { // dead last ... it climbs
        const cl = t > EV.climbs - 0.2;
        p("guy", { arms: "fists", armK: cl ? 0.5 + 0.5 * Math.abs(Math.sin(t * 9)) : 0.3, expr: after(EV.hundred) ? "laugh" : cl ? "grin" : after(EV.dead) ? "sad" : "nervous" }, M.crank[0], M.crank[1]);
        p("f3", { arms: cl ? "up" : undefined, armK: 0.7, expr: cl ? "laugh" : "smile", look: 0.6 }, M.cheer1[0], M.cheer1[1]);
        if (cl) { const y = boardY(t); for (const t0 of [EV.ten - 0.1, EV.oneK - 0.1, EV.hundred - 0.1]) sparkRing([POLE.x, y + 1.02, POLE.z + 0.02], t0, 5, 1.34, 0.8, -0.25, 0.3); }
        break;
      }
      case 9: p("guy", { prop: "paintbrush", look: 0.8, expr: after(EV.appointment) ? "cool" : after(EV.address) ? "whistle" : "smile" }, M.painter[0], M.painter[1], 0, { flip: true }); break; // mirrored: the brush hand reaches toward the address board
      case 10: { // the phone won't stop ringing
        sit("guy", { expr: "cool", arms: "cross", armK: 1, look: -0.7 }, M.armSit);
        if (Math.floor(t * 3) % 2 === 0) fx({ key: "ring", draw: ring, p: [M.side[0], 0.6, M.side[1]], size: 0.2 + 0.03 * Math.sin(t * 20), op: 0.9 });
        break;
      }
      case 11: { // the caller on the high street
        p("caller", { prop: "phoneEar", expr: after(EV.saturday) ? "laugh" : "grin", talk: talk("caller", 3) }, M.caller[0], M.caller[1]);
        break;
      }
      case 12: sit("guy", { prop: "phoneEar", expr: "cool", talk: talk("guy", 4) }, M.armSit); break;
      case 13: { // number one; nobody has ever eaten there
        if (t < EV.eighteen2) sparkRing([POLE.x, 14.2 + 1.02, POLE.z + 0.02], EV.one - 0.1, 7, 1.36, 0.82, -0.25, 0.35);
        p("guy", { arms: after(EV.nobody) ? "cross" : "up", armK: 0.8, expr: after(EV.nobody) ? "cool" : "laugh" }, M.proud[0], M.proud[1]);
        if (t > EV.one && t < EV.nobody) { const v = new THREE.Vector3(); this.garden.plaque.getWorldPosition(v); sparkRing([v.x, v.y, v.z], EV.one, 4, 0.25, 0.25, 0, 0.18); }
        if (t > EV.nobody - 0.2) for (let i = 0; i < 10; i++) { const u = ((t - EV.nobody) * 0.15 + hh(i, 9)) % 1; fx({ key: "mote", draw: mote, px: 64, p: [0.25 + hh(i, 1) * 0.8, 0.95 + u * 0.6, 0.3 + hh(i, 2) * 0.5], size: 0.022, op: 0.8 * Math.sin(u * Math.PI) }); }
        break;
      }
      case 14: case 16: { // the high street at blue hour: empty vs busy, the queue, the waiting list
        p("waiter", { expr: id === 16 && t > EV.empty ? "yawn" : "bored", arms: "cross", armK: 1 }, -6.0, 0.5); // in his doorway, nobody to serve
        BUSY.forEach(([x, z], i) => sit(EXTRA(i), { expr: (["laugh", "grin", "smile_closed", "laugh", "grin", "smile"] as const)[i % 6] }, [x, z]));
        p("doorman", { prop: "clipboard", expr: "stern" }, 6.0, 0.62);
        const qn = id === 16 ? 16 : 8;
        for (let i = 0; i < qn; i++) p(EXTRA(8 + i), { expr: (["bored", "smile", "whistle", "smile_closed", "bored", "grin"] as const)[i % 6], prop: i % 4 === 1 ? "phone" : null }, 6.9 + i * 0.95, 1.75 + (i % 2) * 0.22);
        if (id === 14) { // the passer-by can't tell what's good, copies the crowd
          if (t < EV.copy) p("passer", { expr: after(EV.tell) ? "nervous" : "neutral", look: t < EV.tell ? 0 : t < EV.good + 0.3 ? -1.2 : 1.2 }, M.passer[0], M.passer[1]);
          else { const x = passerX(t); p("passer", { expr: "smile", side: { phase: Math.floor(((t * 2.1) % 1) * 10) / 10, mode: "march" } }, x, M.passer[1], 0, { dir: [1, 0] }); }
        }
        break;
      }
      case 15: { // "strangers" posting reviews ... his mates in disguise
        sit("f1d", { prop: "phone", expr: after(EV.mates) ? "wink" : "grin" }, M.sofaL);
        sit("f2d", { prop: t < EV.proof2 + 0.18 ? "hold" : "phone", expr: after(EV.mates) ? "laugh" : "smile" }, M.sofaM);
        sit("f3d", { prop: "phone", expr: "grin" }, M.sofaR);
        break;
      }
      case 17: { // he finally opens: lights, chef, real guests, a one-pound microwave meal
        const CHEF_A: [number, number] = [-1.08, 2.5]; // in front of the door leaf (tip z 1.78), behind the diners' chairs (z 2.8+)
        // the door swings open, the chef steps out of the shed onto the step, arms up
        if (t < EV.night) walk("chef", { expr: "smile" }, [M.door[0], 0.45], M.door, EV.opens - 0.05, 0.5, { arms: "up", armK: 0.8, expr: "grin" });
        // out of the door and forward first, so he passes in front of the open door leaf (never through it), then left
        // along the front of the microwave cart (never behind it) to his spot beside it
        else if (t < EV.night + 0.4) walk("chef", { expr: "whistle" }, M.door, CHEF_A, EV.night, 0.4);
        else walk("chef", { expr: "whistle" }, CHEF_A, M.chefM, EV.night + 0.4, 0.75, { expr: after(EV.microwave + 0.2) ? "grin" : "whistle", arms: after(EV.microwave + 0.2) ? "up" : undefined, armK: 0.35, look: 0.8 });
        walk("guest", { expr: "smile" }, [3.2, 2.95], M.dinerL, EV.guests - 0.45, 1.5, { expr: "grin" }, SEAT);
        walk("diner", { expr: "smile" }, [3.2, 2.95], M.dinerR, EV.guests - 0.05, 1.2, { expr: "smile" }, SEAT);
        pop("DING!", "#ffd23a", [M.micro[0] + 0.1, 1.3, M.micro[1] + 0.1], EV.microwave, 0.3, 0.9);
        if (t > EV.opens - 0.1 && t < EV.opens + 1.2) sparkRing([M.door[0], 1.0, 1.02], EV.opens, 6, 0.62, 0.85, 0, 0.24); // round the doorway, under the sign
        break;
      }
      case 18: case 19: {
        const lean = id === 18 ? smooth((t - EV.leans) / 0.35) : 1;
        sit("guest", { expr: id === 19 ? (after(EV.sorry2) ? "shock" : "nervous") : after(EV.terrible) ? "pained" : "nervous" }, M.dinerL);
        sit("diner", { expr: id === 19 ? (t < EV.dEnd + 0.1 ? "grin" : "smile") : t > EV.leans - 0.1 ? "smile" : "pained", talk: talk("diner", 5), tilt: -lean * 8, look: lean > 0.5 ? 1 : 0 }, M.dinerR);
        p("chef", { expr: id === 19 ? (after(EV.sorry2) ? "cool" : "smile") : "smile", arms: id === 19 && after(EV.sorry2) ? "cross" : undefined, armK: 1, talk: talk("chef", 6), look: -0.6 }, M.chefT[0], M.chefT[1]);
        break;
      }
    }
    void hst;
  }
}
const visibleChainS = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
/** the packed restaurant's diners, seated behind its tables (street set) */
const BUSY: [number, number][] = [];
for (const [tx, tz] of [[-1.6, -1.4], [0.2, -1.2], [1.8, -1.5]]) for (const s of [-1, 1]) BUSY.push([4 + tx + s * 0.36, tz - 0.58]);


// ---------------- live drawings ----------------
const RANKS: [number, number][] = [[EV.ten - 0.15, 10000], [EV.oneK - 0.15, 1000], [EV.hundred - 0.15, 100]];
/** [shown rank, previous rank] at time t */
function rankAt(t: number, id: number): [number, number] {
  if (id === 1 || id > 13 || (id === 13 && t >= EV.number - 0.05)) return [1, 100];
  if (id === 13) return [100, 100];
  let cur = 18149, prev = 18149; for (const [t0, v] of RANKS) if (t >= t0) { prev = cur; cur = v; } return [cur, prev];
}
function flipU(t: number, id: number) {
  if (id === 13) return clamp01((t - EV.number + 0.05) / 0.3);
  if (id !== 8) return 1;
  for (const [t0] of RANKS) if (t >= t0 && t < t0 + 0.3) return (t - t0) / 0.3;
  return 1;
}
const fmt = (n: number) => "#" + n.toLocaleString("en-GB");
function boardDraw(g: CanvasRenderingContext2D, w: number, h: number, cur: number, prev: number, u: number, last: boolean) {
  g.fillStyle = "#0e1016"; g.fillRect(0, 0, w, h);
  const fit = (txt: string, wt: 900 | 800, px: number, maxW: number) => { g.font = FONT(wt, px); g.font = FONT(wt, px * Math.min(1, maxW / g.measureText(txt).width)); };
  g.fillStyle = "#1d2a3a"; g.fillRect(0, 0, w, h * 0.2); fit("BEST RESTAURANTS · LONDON", 900, h * 0.1, w * 0.84); g.fillStyle = "#ffd23a"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("BEST RESTAURANTS · LONDON", w / 2, h * 0.105);
  // split-flap: the old number's top half folds down, then the new number's bottom half
  const tile = (txt: string, top: boolean, sy: number) => {
    g.save(); const cy = h * 0.56; g.beginPath(); if (top) g.rect(0, h * 0.24, w, cy - h * 0.24); else g.rect(0, cy, w, h * 0.88 - cy); g.clip();
    g.translate(0, cy); g.scale(1, sy); g.translate(0, -cy);
    g.fillStyle = "#1e2028"; g.fillRect(w * 0.06, h * 0.25, w * 0.88, h * 0.62); fit(txt, 900, h * 0.48, w * 0.74); g.fillStyle = cur === 1 && txt === "#1" ? "#ffd23a" : "#f4f2ec"; g.fillText(txt, w / 2, cy + h * 0.02); g.restore();
  };
  const a = fmt(prev), b = fmt(cur);
  if (u >= 1) { tile(b, true, 1); tile(b, false, 1); }
  else if (u < 0.5) { tile(b, true, 1); tile(a, false, 1); tile(a, true, 1 - u * 2); }
  else { tile(b, true, 1); tile(a, false, 1); tile(b, false, (u - 0.5) * 2); }
  g.fillStyle = "#000"; g.fillRect(w * 0.06, h * 0.555, w * 0.88, h * 0.012);
  fit("THE SHED  ·  out of 18,149", 800, h * 0.075, w * 0.8); g.fillStyle = "#9aa3b2"; g.fillText("THE SHED  ·  out of 18,149", w / 2, h * 0.94);
  if (last) { g.save(); g.translate(w * 0.82, h * 0.3); g.rotate(0.3); g.fillStyle = "#e23d3d"; g.fillRect(-w * 0.14, -h * 0.07, w * 0.28, h * 0.14); g.font = FONT(900, h * 0.09); g.fillStyle = "#fff"; g.fillText("LAST", 0, h * 0.005); g.restore(); }
}
function laptopDraw(g: CanvasRenderingContext2D, w: number, h: number, t: number) {
  g.fillStyle = "#f4f6f8"; g.fillRect(0, 0, w, h); g.fillStyle = "#1d2a3a"; g.fillRect(0, 0, w, h * 0.14);
  g.font = FONT(900, h * 0.07); g.fillStyle = "#ffd23a"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("★ TOP TABLES", w * 0.04, h * 0.07);
  g.fillStyle = "#1d2a3a"; g.font = FONT(900, h * 0.075); g.fillText("Add your restaurant", w * 0.06, h * 0.24);
  const field = (y: number, label: string, val: string) => { g.font = FONT(800, h * 0.045); g.fillStyle = "#6a7384"; g.fillText(label, w * 0.06, y); g.fillStyle = "#ffffff"; g.fillRect(w * 0.06, y + h * 0.03, w * 0.88, h * 0.09); g.strokeStyle = "#c8ced8"; g.lineWidth = 3; g.strokeRect(w * 0.06, y + h * 0.03, w * 0.88, h * 0.09); g.fillStyle = "#16161c"; g.font = FONT(800, h * 0.055); g.fillText(val, w * 0.08, y + h * 0.077); };
  const nm = "The Shed", n = Math.floor(clamp01((t - EV.guy) / 1.4) * nm.length);
  field(h * 0.34, "Name", nm.slice(0, n) + (n < nm.length && Math.floor(t * 4) % 2 ? "|" : ""));
  field(h * 0.52, "Type", t > EV.lists ? "Restaurant" : "");
  const done = t > EV.restaurant; g.fillStyle = done ? "#2fa36b" : "#ff6a13"; g.fillRect(w * 0.3, h * 0.76, w * 0.4, h * 0.13); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = FONT(900, h * 0.065); g.fillText(done ? "LISTED ✓" : "LIST IT", w / 2, h * 0.826);
}
function phoneDraw(g: CanvasRenderingContext2D, w: number, h: number, n: number, buzz: number) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1d3a6a"); gr.addColorStop(1, "#0e1a30"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = "#e23d3d"; g.fillRect(w * 0.06, h * 0.05, w * 0.88, h * 0.1); g.fillStyle = "#fff"; g.font = FONT(900, h * 0.045); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(`${n} missed calls`, w / 2, h * 0.1);
  g.font = FONT(800, h * 0.05); g.fillText("Incoming call", w / 2, h * 0.32); g.font = FONT(900, h * 0.07); g.fillText("Unknown", w / 2, h * 0.41);
  g.fillStyle = "#2fbf6a"; g.beginPath(); g.arc(w * 0.7, h * 0.82, w * 0.13 * (1 + 0.1 * buzz), 0, 7); g.fill(); g.fillStyle = "#e23d3d"; g.beginPath(); g.arc(w * 0.3, h * 0.82, w * 0.13, 0, 7); g.fill();
}
/** the review app, laid out still for the full-frame insert: the screen band 0.69-0.80 stays empty, because that is
 *  exactly where the narration captions land on this framing (no caption ever sits on a review) */
function reviewsDraw(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = "#f4f6f8"; g.fillRect(0, 0, w, h);
  const fit = (txt: string, wt: 900 | 800, px: number, maxW: number) => { g.font = FONT(wt, px); g.font = FONT(wt, px * Math.min(1, maxW / g.measureText(txt).width)); };
  g.fillStyle = "#1d2a3a"; g.fillRect(0, 0, w, h * 0.12); fit("★ TOP TABLES", 900, h * 0.04, w * 0.86); g.fillStyle = "#ffd23a"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("★ TOP TABLES", w * 0.06, h * 0.06);
  g.fillStyle = "#16161c"; fit("The Shed", 900, h * 0.056, w * 0.88); g.fillText("The Shed", w * 0.06, h * 0.175);
  g.fillStyle = "#e8a020"; fit("★★★★★  1,204 reviews", 900, h * 0.036, w * 0.88); g.fillText("★★★★★  1,204 reviews", w * 0.06, h * 0.233);
  const lh = h * 0.04;
  const card = (q: string, who: string, y: number) => {
    g.font = FONT(800, h * 0.034); const lines = wrapLines(g, `"${q}"`, w * 0.82), cardH = h * 0.034 + h * 0.045 + lines.length * lh + h * 0.036;
    g.fillStyle = "#ffffff"; g.fillRect(w * 0.04, y, w * 0.92, cardH);
    g.fillStyle = "#e8a020"; g.font = FONT(900, h * 0.034); g.fillText("★★★★★", w * 0.08, y + h * 0.036);
    g.fillStyle = "#16161c"; g.font = FONT(800, h * 0.034); lines.forEach((ln, i) => g.fillText(ln, w * 0.08, y + h * 0.083 + i * lh));
    g.fillStyle = "#6a7384"; g.font = FONT(800, h * 0.029); g.fillText("— " + who, w * 0.08, y + h * 0.083 + lines.length * lh + h * 0.006);
    return y + cardH;
  };
  const yA = card("Best meal of my life.", "Gerald, 54", h * 0.265);
  card("Worth the six-month wait!", "Dave from Leeds", yA + h * 0.018); // ends before 0.69: the caption band below stays clear
  card("I would sell my car.", "Not his mate", h * 0.81);
}
function wrapLines(g: CanvasRenderingContext2D, s: string, mw: number) { const out: string[] = []; let line = ""; for (const wd of s.split(" ")) { const tst = line ? line + " " + wd : wd; if (g.measureText(tst).width > mw && line) { out.push(line); line = wd; } else line = tst; } out.push(line); return out; }
function chalkDraw(g: CanvasRenderingContext2D, w: number, h: number, wr: number[]) {
  // slate: deep green, lighter in the middle, old eraser swirls and chalk dust
  const bg = g.createRadialGradient(w * 0.45, h * 0.42, 30, w / 2, h / 2, w * 0.72); bg.addColorStop(0, "#35503f"); bg.addColorStop(1, "#1f3329"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.lineCap = "round";
  for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(225,235,228,${0.035 + 0.035 * hh(i, 5)})`; g.lineWidth = 34 + 40 * hh(i, 6); g.beginPath(); g.ellipse(hh(i, 1) * w, hh(i, 2) * h, 60 + hh(i, 3) * 140, 18 + hh(i, 7) * 30, hh(i, 4) * 3, 0, 4 + 2 * hh(i, 8)); g.stroke(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(235,240,235,${0.05 + 0.1 * hh(i, 11)})`; g.fillRect(hh(i, 12) * w, hh(i, 13) * h, 1.5 + 2 * hh(i, 14), 1.5); }
  // a hand-drawn chalk border
  g.strokeStyle = "rgba(240,238,228,0.55)"; g.lineWidth = 5; g.beginPath();
  const bx = 30, by = 28; g.moveTo(bx, by + 3); g.lineTo(w - bx + 2, by); g.lineTo(w - bx - 1, h - by + 2); g.lineTo(bx + 2, h - by - 1); g.closePath(); g.stroke();
  // chalk lettering: drawn on its own layer, then grained (bits of slate show through), wiped on left to right
  const layer = document.createElement("canvas"); layer.width = w; layer.height = h; const c = layer.getContext("2d")!;
  const line = (txt: string, y: number, px: number, k: number, col: string, tilt: number) => { if (k <= 0) return; c.save(); c.font = FONT(900, px); c.textAlign = "center"; c.textBaseline = "middle";
    const tw = Math.min(c.measureText(txt).width, w * 0.7), sc = tw / c.measureText(txt).width; c.beginPath(); c.rect(w / 2 - tw / 2 - 12, y - px, (tw + 24) * k, px * 2); c.clip();
    c.translate(w / 2, y); c.rotate(tilt); c.scale(sc, 1); c.fillStyle = col; c.fillText(txt, 0, 0); c.restore(); };
  line("MENU", h * 0.15, 96, wr[0], "#fff1d6", -0.02); line("~ moods only ~", h * 0.29, 44, wr[1], "#cfeeff", 0.01);
  line("LOVE", h * 0.46, 84, wr[2], "#ffb0d4", -0.015); line("COMFORT", h * 0.63, 84, wr[3], "#ffd08a", 0.012); line("CONTEMPLATION", h * 0.8, 66, wr[4], "#d4f4b8", -0.01);
  if (wr[0] >= 1) { c.strokeStyle = "#fff1d6"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(w * 0.33, h * 0.22); c.quadraticCurveTo(w * 0.5, h * 0.235, w * 0.67, h * 0.215); c.stroke(); }
  if (wr[2] >= 1) { const hx = w * 0.73, hy = h * 0.455, s2 = 20; c.fillStyle = "#ffb0d4"; c.beginPath(); c.moveTo(hx, hy + s2); c.bezierCurveTo(hx - s2 * 1.6, hy - s2 * 0.2, hx - s2 * 0.6, hy - s2 * 1.4, hx, hy - s2 * 0.4); c.bezierCurveTo(hx + s2 * 0.6, hy - s2 * 1.4, hx + s2 * 1.6, hy - s2 * 0.2, hx, hy + s2); c.fill(); }
  c.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 5200; i++) { c.fillStyle = `rgba(0,0,0,${0.25 + 0.6 * hh(i, 21)})`; c.fillRect(hh(i, 22) * w, hh(i, 23) * h, 1 + 2.5 * hh(i, 24), 1 + 1.5 * hh(i, 25)); }
  g.globalAlpha = 0.93; g.drawImage(layer, 0, 0); g.globalAlpha = 1;
}
