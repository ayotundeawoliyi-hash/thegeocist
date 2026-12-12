// The Barings world: five sets placed far apart (only the current one is shown), lit per set like a clean bright
// "realistic" CG short: sun + sky fill + an image-based environment (outdoor sky probe or studio room probe), soft
// shadows, light shafts. update(id, f, cam) poses everything for shot `id` at frame f (pure function of id + f):
// camera, light, live screens and boards, props, the flat 2D cast (with talking mouths, blinks, glances) and effects.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CardPool, Put, Act, CAST2 } from "../yahoo/cast2d";
import { skyDome } from "../yahoo/town";
import { FONT } from "../yahoo/logos";
import "./cast";
import { TRADERS, PASSERS } from "./cast";
import { buildStreet, buildRoom, Street, Room } from "./london";
import { buildFloor, Floor, nikkeiChart, HOLE_X, HOLE_Z0 } from "./floor";
import { buildKobe, buildAirport, Kobe, Air, departures } from "./places";
import { SHOTS, EV, FPS, ORIGIN, SetId, V3, camAt, clamp01, smooth, easeOut } from "./story";
import { canvasTex } from "./real";

const hh = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** blink: 0 open, 1 closed for ~3 frames every 1.3-3 s */
const blinkAt = (t: number, s: number) => { const f = Math.round(t * FPS); let b = Math.round(-50 * hh(s, 1)); for (let n = 0; b <= f && n < 400; n++) { const k = f - b; if (k >= 0 && k < 4) return [0.6, 1, 1, 0.5][k]; b += Math.round(40 + 50 * hh(s * 13 + n, 2)); } return 0; };
/** talking mouth: open / half / closed every ~3 frames, with short pauses between phrases */
export const chatter = (t: number, s: number) => { const n = Math.floor(t * 9.5 + s * 3.1); const ph = (t * 0.7 + hh(s, 4)) % 1; if (ph > 0.8) return 0; return [2, 1, 2, 0, 1, 2, 1, 0][Math.floor(hh(n, s + 5) * 8)]; };
/** eye glances: hold a direction 0.8-2 s, then flick */
const glance = (t: number, s: number) => { const g = Math.floor(t / (0.55 + hh(s, 6) * 0.8) + hh(s, 7)); return [0, -1.2, 0.5, 1.2, -0.5, 0.9, -0.9][Math.floor(hh(g, s + 8) * 7)]; };
const glanceY = (t: number, s: number) => { const g = Math.floor(t / (0.7 + hh(s, 9) * 0.6) + hh(s, 10)); return [0, -0.6, 0, 0.5, -0.3][Math.floor(hh(g, s + 11) * 5)]; };

// ---------------- 2D effect sprites ----------------
type Fx = { key: string; draw: (g: CanvasRenderingContext2D, w: number, h: number) => void; px?: number; p: V3; size: number; rot?: number; op?: number; flat?: boolean };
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
const puff = (g: CanvasRenderingContext2D, w: number) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(214,200,178,0.9)"); gr.addColorStop(0.6, "rgba(196,182,160,0.5)"); gr.addColorStop(1, "rgba(190,175,150,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); };
const note = (g: CanvasRenderingContext2D, w: number) => { g.save(); g.translate(w / 2, w / 2); g.fillStyle = "#b9a7d6"; g.fillRect(-w * 0.45, -w * 0.22, w * 0.9, w * 0.44); g.strokeStyle = "#6a5a8a"; g.lineWidth = w * 0.03; g.strokeRect(-w * 0.41, -w * 0.18, w * 0.82, w * 0.36);
  g.fillStyle = "#6a5a8a"; g.font = FONT(900, w * 0.22); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("£50", 0, w * 0.01); g.restore(); };
const spark = (g: CanvasRenderingContext2D, w: number) => { g.translate(w / 2, w / 2); g.fillStyle = "#fff6c8"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? w * 0.12 : w * 0.48; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); };
const bang = (txt: string, col: string) => (g: CanvasRenderingContext2D, w: number) => { g.font = FONT(900, w * 0.7); g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = w * 0.09; g.strokeStyle = "#16161c"; g.strokeText(txt, w / 2, w / 2); g.fillStyle = col; g.fillText(txt, w / 2, w / 2); };

type Rig = { sky: [string, string, string]; hemi: [string, string, number]; sun: [string, number]; dir: V3; env: "out" | "in"; envI: number; fog?: [string, number, number]; glow: number; bg?: string };
const RIG: Record<SetId, Rig> = {
  street: { sky: ["#3f86dc", "#86bdf0", "#dcecf8"], hemi: ["#e4f0ff", "#b8ae9c", 1.0], sun: ["#fff0dc", 3.1], dir: [0.6, 1.0, 1.1], env: "out", envI: 0.75, fog: ["#dcecf8", 90, 420], glow: 0.42 },
  floor: { sky: ["#3f86dc", "#86bdf0", "#e6f2fa"], hemi: ["#eef3ff", "#a8a092", 1.0], sun: ["#fff4e0", 2.8], dir: [-1, 0.6, -0.15], env: "in", envI: 0.55, glow: 0.42 },
  room: { sky: ["#3f86dc", "#86bdf0", "#dcecf8"], hemi: ["#fff1dc", "#9a7a5a", 0.85], sun: ["#ffe6c4", 3.0], dir: [-1, 0.62, 0.12], env: "in", envI: 0.45, glow: 0.42 },
  kobe: { sky: ["#4a7ad0", "#a9c4e8", "#ffe2c4"], hemi: ["#fff0e0", "#9a8a80", 1.15], sun: ["#ffd0a0", 3.2], dir: [0.55, 0.95, 0.5], env: "out", envI: 0.8, fog: ["#f2dccb", 60, 300], glow: 0.45 },
  air: { sky: ["#4a90e0", "#9ccaf2", "#e8f4fb"], hemi: ["#f0f6ff", "#b0aa9e", 1.05], sun: ["#fff6e6", 2.6], dir: [0.35, 1, 0.15], env: "in", envI: 0.6, glow: 0.42 },
};

export class World {
  root = new THREE.Group();
  cards = new CardPool(); fx = new FxPool();
  sky: THREE.Mesh; hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight; fog = new THREE.Fog("#dcecf8", 90, 420);
  street: Street; floor: Floor; room: Room; kobe: Kobe; air: Air;
  sets: Record<SetId, THREE.Group>;
  private envs: Partial<Record<"out" | "in", THREE.Texture>> = {};
  sepia = 0;
  constructor() {
    const R = this.root;
    this.sky = skyDome("#3f86dc", "#86bdf0", "#dcecf8"); this.sky.layers.set(0); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#e4f0ff", "#b8ae9c", 1.0); R.add(this.hemi);
    this.sun = new THREE.DirectionalLight("#fff0dc", 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.025; this.sun.shadow.radius = 3; R.add(this.sun, this.sun.target);
    this.street = buildStreet(); this.floor = buildFloor(); this.room = buildRoom(); this.kobe = buildKobe(); this.air = buildAirport();
    this.sets = { street: this.street.root, floor: this.floor.root, room: this.room.root, kobe: this.kobe.root, air: this.air.root };
    for (const k of Object.keys(this.sets) as SetId[]) { this.sets[k].position.set(...ORIGIN[k]); R.add(this.sets[k]); }
    R.add(this.cards.root, this.fx.root);
    this.cards.root.traverse((o) => o.layers.set(0));
  }
  /** build the two environment probes (needs the renderer once) */
  initEnv(r: THREE.WebGLRenderer) {
    const pm = new THREE.PMREMGenerator(r);
    this.envs.in = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    const sc = new THREE.Scene(); const d = skyDome("#3f86dc", "#9ccaf2", "#eaf4fb"); d.layers.set(0); sc.add(d);
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(800, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#a9a49a" })); gnd.position.y = -2; sc.add(gnd);
    const sunb = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 5) })); sunb.position.set(300, 500, 400); sc.add(sunb);
    this.envs.out = pm.fromScene(sc, 0.02).texture; pm.dispose();
  }

  private light(set: SetId, id: number, focus: V3, R: number, scene: THREE.Scene) {
    const L = RIG[set], U = (this.sky.material as THREE.ShaderMaterial).uniforms;
    U.top.value.set(L.sky[0]); U.mid.value.set(L.sky[1]); U.hor.value.set(L.sky[2]);
    this.hemi.color.set(L.hemi[0]); this.hemi.groundColor.set(L.hemi[1]); this.hemi.intensity = L.hemi[2];
    this.sun.color.set(L.sun[0]); this.sun.intensity = L.sun[1];
    let dir = L.dir;
    const cut = set === "floor" && [5, 8, 13, 17, 18, 19, 23].includes(id);
    if (cut) { dir = [0.35, 0.9, 1]; this.sun.intensity = 2.6; this.hemi.intensity = 1.15; }
    const F = new THREE.Vector3(...focus).add(new THREE.Vector3(...ORIGIN[set])), d = new THREE.Vector3(...dir).normalize();
    this.sun.position.copy(F).addScaledVector(d, 80); this.sun.target.position.copy(F);
    Object.assign(this.sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 10, far: 200 }); this.sun.shadow.camera.updateProjectionMatrix();
    scene.environment = this.envs[L.env] ?? null; (scene as unknown as { environmentIntensity: number }).environmentIntensity = L.envI;
    scene.background = null;
    scene.fog = L.fog ? this.fog : null; if (L.fog) { this.fog.color.set(L.fog[0]); this.fog.near = L.fog[1]; this.fog.far = L.fog[2]; }
    this.cards.glow = L.glow;
    this.floor.light.intensity = set === "floor" ? (cut ? 26 : 8) : 0;
  }

  // ---------------- per frame ----------------
  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], c = camAt(id, f);
    cam.layers.enableAll();
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); if (c.roll) cam.rotateZ(c.roll);
    if (cam.fov !== c.fov || cam.far < 1500) { cam.fov = c.fov; cam.far = 1500; cam.near = 0.08; cam.updateProjectionMatrix(); }
    for (const k of Object.keys(this.sets) as SetId[]) this.sets[k].visible = k === s.set;
    this.sky.position.copy(cam.position);
    this.light(s.set, id, s.focus, s.R, scene);
    this.sepia = id === 20 ? 0.55 : 0;
    this.props(id, t, s.set);
    const puts: Put[] = [], fx: Fx[] = [];
    this.stage(id, t, s.set, puts, fx);
    for (const [i, u] of puts.entries()) this.life(u, t, i);
    cam.updateMatrixWorld();
    this.cards.sync(puts, cam, 0);
    this.fx.sync(fx, cam);
    return new THREE.Vector3(...c.look);
  }

  /** blinks, glances, breathing sway for everyone; talking mouths for the ones flagged as speaking */
  private life(u: Put, t: number, i: number) {
    const sd = i * 7.3 + u.who.length * 3.1 + Math.round(u.p[0]) * 0.37;
    if (u.a.side) { if (u.a.blink === undefined) u.a.blink = blinkAt(t, sd); return; }
    if (u.a.blink === undefined) u.a.blink = blinkAt(t, sd);
    if (u.a.look === undefined) u.a.look = glance(t, sd);
    if (u.a.lookY === undefined) u.a.lookY = glanceY(t, sd);
    const ex = u.a.expr ?? CAST2[u.who].expr, hype = ["laugh", "grin", "yell", "aah", "shock"].includes(ex) ? 1.6 : ["bored", "sad", "cool", "stern"].includes(ex) ? 0.6 : 1;
    u.sq = (u.sq ?? 1) * (1 + 0.018 * hype * Math.sin(t * 3.2 + sd));
    u.roll = (u.roll ?? 0) + 0.03 * hype * Math.sin(t * 1.7 + sd * 1.3);
    if (u.a.talk !== undefined && u.a.talk > 0) { u.a.brow = u.a.talk === 2 ? -1.5 : -0.5; u.a.headTilt = (u.a.headTilt ?? 0) + 3 * Math.sin(t * 5 + sd); }
  }

  // ---------------- props + live screens ----------------
  private props(id: number, t: number, set: SetId) {
    const S = this.street, Fl = this.floor, Rm = this.room;
    if (set === "street") {
      S.banner.visible = t > EV.sold - 0.05; { const u = clamp01((t - EV.sold + 0.05) / 0.3); S.banner.scale.set(1, 0.3 + 0.7 * easeOut(u), 1); S.banner.rotation.x = (1 - easeOut(u)) * 0.6 + Math.sin(t * 2) * 0.02; }
      const sink = id === 14 ? easeOut((t - EV.more) / 1.2) : 0;
      S.bank.position.y = -sink * 2.6 + (id === 14 && t > EV.more - 0.1 ? Math.sin(t * 50) * 0.05 * (1 - sink) : 0); S.bank.rotation.z = sink * 0.045; S.bank.rotation.x = sink * 0.02;
      S.crack.visible = id === 14 && t > EV.more - 0.05; S.crack.scale.set(1, 1, 0.3 + 0.7 * easeOut((t - EV.more) / 0.4));
      // shot 2: the bus wipes across the lens and clears out before the camera pushes in (it used to drive through the camera)
      const bu = id === 2 ? (t - 2.1) / 1.25 : (t - 68.2) / 1.9;
      S.bus.visible = (id === 2 && bu < 1.3) || id === 21; S.bus.position.set(id === 2 ? -4 + bu * 34 : -30 + bu * 55, 0, 13); S.bus.rotation.y = 0;
      S.coin.visible = id === 21 && t > EV.pound2 - 0.6;
      if (S.coin.visible) { const u = clamp01((t - EV.pound2 + 0.6) / 0.75), y = 1.2 + Math.sin(u * Math.PI) * 0.9; S.coin.position.set(-0.1 + u * 0.3, y, 4.55); S.coin.rotation.set(t * 14, 0.3, 0); S.coin.scale.setScalar(0.32); if (u >= 1) { S.coin.rotation.set(0.25, 0.2 + (t - EV.pound2 - 0.15) * 0.8, 0); S.coin.position.set(0.2, 1.38, 4.55); } }
    }
    if (set === "floor") {
      const crash = id === 1 ? 0.55 + 0.1 * Math.sin(t * 3) : id === 6 ? (t > EV.loses ? clamp01((t - EV.loses) / 0.6) * 0.35 : 0) : id === 11 ? clamp01((t - 36.6) / 0.9) : id === 12 ? 1 + clamp01((t - EV.doesnt) / 0.5) * 0.25 - (t > EV.bounce - 0.3 && t < EV.doesnt ? 0.15 * smooth((t - EV.bounce + 0.3) / 0.5) : 0) : 0;
      const q = Math.floor(t * 8) / 8;
      Fl.board.set(`b${q}|${crash.toFixed(2)}`, (g, w, h) => priceBoardDraw(g, w, h, q, crash));
      Fl.chart.set(`c${q}|${crash.toFixed(2)}`, (g, w, h) => nikkeiChart(g, w, h, q, Math.min(1, crash)));
      // the trader's own screen: typing the new account number
      const typed = id === 4 ? (t > EV.secret ? "8".repeat(Math.min(5, Math.floor((t - EV.secret) * 4))) : "") : id === 5 ? "8".repeat(Math.min(5, 1 + Math.floor(Math.max(0, t - EV.n88888) * 6))) : "88888";
      const blink = Math.floor(t * 3) % 2 === 0;
      Fl.desk.set(`d${typed}|${blink}|${id}`, (g, w, h) => deskScreen(g, w, h, typed, blink, id === 4 || id === 5));
      // the shaft: depth by story time
      const D = holeDepth(t); Fl.hole(D);
      Fl.trap.visible = true;
      const lit = id === 5 ? smooth((t - EV.luckiest) / 0.4) : 1;
      Fl.light.intensity *= 0.35 + 0.65 * lit;
      for (const m of Fl.lanterns.children) { const mm = (m as THREE.Mesh).material as THREE.MeshStandardMaterial; if (mm.emissiveIntensity !== undefined && mm.color.getHexString() === "e0262b") mm.emissiveIntensity = 0.2 + 1.4 * lit; }
      Fl.holeSign.set(`h${lit > 0.5}`, (g, w, h) => holeSignDraw(g, w, h));
      Fl.holeSignMesh.position.y = id === 23 || id === 5 || id === 8 ? -2.2 : -2.2;
      Fl.bigSignMesh.visible = id === 13 && t > EV.m827 - 0.1;
      if (Fl.bigSignMesh.visible) { const u = clamp01((t - EV.m827) / 1.9), v = Math.round(827e6 * easeOut(u) / 1e5) * 1e5; Fl.bigSign.set(`m${v}`, (g, w, h) => counterDraw(g, w, h, v)); }
      // LOSS crates: some sliding down the chute, the rest piled at the bottom of the shaft
      const pile = Math.floor(clamp01((t - 28.5) / 3.7) * 18) + (t > 41.55 ? 30 : 0) + (t > 47 ? 40 : 0);
      const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(), o = new THREE.Vector3(...ORIGIN.floor);
      let n = 0;
      const show = [8, 13, 17, 18, 19, 23, 5].includes(id);
      if (show) {
        for (let i = 0; i < Math.min(pile, 120); i++) { const col = i % 5, row = Math.floor(i / 5) % 3, lay = Math.floor(i / 15);
          e.set(0, hh(i, 1) * 0.8, 0); q4.setFromEuler(e); m4.compose(new THREE.Vector3(HOLE_X - 1.6 + col * 0.8 + hh(i, 2) * 0.1, -D + 0.4 + lay * 0.78, HOLE_Z0 + 1.6 + row * 0.85).add(o), q4, new THREE.Vector3(1, 1, 1)); Fl.crates.setMatrixAt(n++, m4); }
        if (id === 8) for (let k = 0; k < 4; k++) { const u = ((t - 28.5) * 0.8 + k * 0.25) % 1, y = 0.4 - u * u * (D + 0.4);
          e.set(u * 5 + k, u * 3, u * 4); q4.setFromEuler(e); m4.compose(new THREE.Vector3(HOLE_X + (k % 2 ? 0.4 : -0.4), y, 3.6 + (k > 1 ? 0.3 : -0.3)).add(o), q4, new THREE.Vector3(1, 1, 1)); Fl.crates.setMatrixAt(n++, m4); }
      }
      Fl.crates.count = n; Fl.crates.instanceMatrix.needsUpdate = true;
    }
    if (set === "room") {
      const old = id === 20; Rm.tvSet.visible = !old; Rm.easel.visible = old; Rm.candles.visible = old;
      const q = Math.floor(t * 8) / 8;
      Rm.tv.set(`tv${q}`, (g, w, h) => { nikkeiChart(g, w, h, q, 0, "SINGAPORE PROFITS"); g.font = FONT(900, h * 0.2); g.fillStyle = "#36e070"; g.textAlign = "right"; g.fillText("+£££", w * 0.95, h * 0.8); });
    }
    if (set === "kobe") {
      const k = id === 10 ? smooth((t - EV.quake + 0.1) / 0.3) * (1 - smooth((t - 36.0) / 0.5)) : 0;
      this.kobe.houses.forEach((h, i) => { h.rotation.z = k * 0.025 * Math.sin(t * 19 + i * 1.7); h.position.y = k * 0.04 * Math.sin(t * 31 + i); });
      this.kobe.signs.forEach((sg, i) => { sg.rotation.x = k * 0.35 * Math.sin(t * 9 + i * 2.1); });
      this.kobe.poles.forEach((p, i) => { p.rotation.z = k * 0.06 * Math.sin(t * 11 + i) + (t > EV.hits ? 0.12 * smooth((t - EV.hits) / 0.4) * (i === 1 ? 1 : 0) : 0); });
      this.kobe.crack.visible = t > EV.hits; this.kobe.crack.scale.set(1, 1, easeOut((t - EV.hits) / 0.5));
    }
    if (set === "air") {
      const flip = id === 16 ? clamp01((t - EV.called + 0.25) / 1.6) : 0, q = Math.floor(t * 15) / 15;
      this.air.board.set(`a${flip > 0 && flip < 1 ? q : 0}|${flip.toFixed(2)}`, (g, w, h) => departures(g, w, h, q, flip));
    }
  }

  // ---------------- the cast + effects, shot by shot ----------------
  private stage(id: number, t: number, set: SetId, P: Put[], X: Fx[]) {
    const O = ORIGIN[set], SC = 1.38;
    const p = (who: string, a: Act, x: number, z: number, y = 0, ex: Partial<Put> = {}) => P.push({ ...ex, who, a, p: [x + O[0], y + O[1], z + O[2]], s: SC * (ex.s ?? 1) });
    const fx = (r: Fx) => X.push({ ...r, p: [r.p[0] + O[0], r.p[1] + O[1], r.p[2] + O[2]] });
    const after = (t0: number) => t >= t0 - 0.06;
    const talk = (sd: number, on = true) => (on ? chatter(t, sd) : 0);
    const walk = (who: string, a: Act, from: [number, number], to: [number, number], t0: number, dur: number, aTo?: Act, y = 0, mode: "march" | "run" = "march") => {
      const u = (t - t0) / dur;
      if (u < 0) { p(who, a, from[0], from[1], y); return; }
      if (u >= 1) { p(who, aTo ?? a, to[0], to[1], y); return; }
      p(who, { expr: (aTo ?? a).expr, side: { phase: Math.floor(((t * (mode === "run" ? 3.2 : 2.1)) % 1) * 10) / 10, mode } }, from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, y, { dir: [to[0] - from[0], to[1] - from[1]] });
    };
    const notes = (n: number, at: V3, t0: number, spread = 1.6) => { for (let i = 0; i < n; i++) { const u = ((t - t0) * 0.55 + hh(i, 3)) % 1; fx({ key: "note", draw: note, p: [at[0] + (hh(i, 4) - 0.5) * spread + Math.sin(t * 2 + i) * 0.3, at[1] + u * 2.6, at[2] + (hh(i, 5) - 0.5) * spread], size: 0.42, rot: Math.sin(t * 3 + i) * 0.8, op: 1 - u * u }); } };
    const dust = (n: number, at: V3, t0: number, r = 1.5, life = 1.2) => { for (let i = 0; i < n; i++) { const u = (t - t0 - hh(i, 9) * 0.2) / life; if (u < 0 || u > 1) continue; fx({ key: "puff", draw: puff, p: [at[0] + (hh(i, 6) - 0.5) * r * (0.5 + u), at[1] + u * 1.2 + hh(i, 7) * 0.4, at[2] + (hh(i, 8) - 0.5) * r * 0.4], size: 0.8 + u * 1.6, op: 0.85 * (1 - u) }); } };
    const pop = (txt: string, col: string, at: V3, t0: number, size = 0.7, dur = 1.2) => { const u = (t - t0) / dur; if (u < 0 || u > 1) return; fx({ key: "bang" + txt + col, draw: bang(txt, col), p: [at[0], at[1] + u * 0.2, at[2]], size: size * (u < 0.12 ? 0.5 + 4 * u : 1), op: u > 0.8 ? (1 - u) * 5 : 1 }); };
    const pitRing = (sd: number, k: number) => { // traders on the pit tiers, yelling and signalling
      TRADERS.forEach((w, i) => { const a = -2.4 + (i / TRADERS.length) * 4.8, r = i % 2 ? 3.6 : 4.4, y = i % 2 ? 0.22 : 0.44;
        p(w, { arms: (Math.floor(t * 2 + i) % 3 === 0) ? "up" : (i % 2 ? "fists" : "shrug"), armK: 0.6 + 0.4 * Math.abs(Math.sin(t * 4 + i)), talk: talk(sd + i * 2.7, k > hh(i, 11)), expr: k > 0.5 ? "yell" : undefined }, 1.5 + Math.sin(a) * r, -3.5 - Math.cos(a) * r * 0.9, y); });
    };
    const HY = (D: number) => -D; // shaft floor height
    switch (id) {
      case 1: {
        p("nick", { arms: "up", armK: 1, expr: "yell", talk: talk(1) }, 1.5, -2.6);
        pitRing(3, 1); notes(10, [1.5, 1.4, -2.6], 0, 2.2);
        break;
      }
      case 2: {
        p("boss1", { expr: after(EV.sold) ? "shock" : "smile", talk: t < EV.sold ? talk(5) : 0 }, 1.1, 5.0); p("buyer", { expr: "smile_closed", arms: after(EV.pound) ? "up" : undefined, armK: 0.6, talk: t > EV.sold && t < EV.pound ? talk(6) : 0 }, -0.9, 5.2);
        walk("p0", {}, [-9, 6.0], [-2.5, 6.0], 2.1, 3.4); walk("p3", {}, [8, 6.3], [3.6, 6.3], 2.4, 3.0); p("p1", { expr: after(EV.sold) ? "aah" : "bored" }, -5.5, 6.2); p("p5", { expr: after(EV.sold) ? "shock" : "whistle" }, 5.6, 5.8);
                if (after(EV.pound)) fx({ key: "coin1", draw: (g, w) => { const gr = g.createRadialGradient(w * 0.42, w * 0.4, 4, w / 2, w / 2, w / 2); gr.addColorStop(0, "#fff0b0"); gr.addColorStop(1, "#c8901f"); g.fillStyle = gr; g.beginPath(); g.arc(w / 2, w / 2, w * 0.45, 0, 7); g.fill(); g.font = FONT(900, w * 0.42); g.fillStyle = "#8a6418"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("£1", w / 2, w * 0.53); }, p: [-0.4, 2.0 + Math.sin(clamp01((t - EV.pound) / 0.7) * Math.PI) * 0.6, 5.0], size: 0.36, rot: t * 6 });
        break;
      }
      case 3: {
        p("mate", { prop: "clipboard", expr: after(EV.mistake) ? "shock" : "smile", talk: t < EV.mistake ? talk(7) : 0 }, -3.4, -0.9);
        p("nick", { expr: "grin", talk: talk(8, t < 8.5), arms: "shrug", armK: 0.5 }, -1.3, -1.8, 0.0);
        pitRing(9, 0.6);
        pop("!", "#ffd23a", [-3.4, 2.6, -0.9], EV.mistake, 0.8);
        break;
      }
      case 4: {
        p("mate", { cheque: "-£20,000", board: "sign", expr: "nervous", talk: talk(10, t > EV.k20 && t < 11.6) }, -3.6, -0.6);
        if (t < EV.hides - 0.4) walk("nick", { expr: "smile" }, [-0.4, 0.2], [-2.5, -0.4], 10.4, 1.1, { expr: after(11.86) ? "cool" : "smile", talk: talk(11, t > 11.6 && t < 12.3) });
        else p("nick", { expr: after(EV.secret) ? "wink" : "cool", arms: "fists", armK: 0.5 }, -4.75, 3.05);
        break;
      }
      case 5: {
        if (t > EV.five) { const D = holeDepth(t); p("nick", { expr: after(EV.luckiest) ? "grin" : "whistle", arms: after(EV.chinese) ? "up" : undefined, armK: 0.7 }, HOLE_X - 0.6, 3.2, HY(D)); }
        if (t > EV.luckiest) for (let i = 0; i < 6; i++) { const u = ((t - EV.luckiest) * 0.6 + i / 6) % 1; fx({ key: "spark", draw: spark, p: [HOLE_X + (hh(i, 1) - 0.5) * 3.6, -3.4 + (hh(i, 2) - 0.5) * 2, HOLE_Z0 + 0.6], size: 0.3 * Math.sin(u * Math.PI), op: 1 }); }
        break;
      }
      case 6: {
        const sign = after(EV.double2) ? "BUY ×4" : after(EV.double1) ? "BUY ×2" : "BUY";
        p("nick", { cheque: sign, board: "sign", expr: after(EV.double1) ? "yell" : after(EV.loses) ? "shock" : "grin", talk: talk(12, !(t > EV.loses && t < EV.double1 - 0.3)) }, 1.4, -2.9);
        pitRing(13, 0.8);
        pop("▼", "#ff3b30", [3.4, 2.4, -3.4], EV.loses, 1.0);
        break;
      }
      case 7: {
        p("boss1", { expr: "laugh", arms: after(EV.genius) ? "clap" : undefined, armK: Math.abs(Math.sin(t * 9)), talk: talk(14, t < EV.genius) }, 1.5, 1.6);
        p("boss2", { expr: "grin", cheque: after(EV.genius - 0.1) ? "GENIUS!" : undefined, board: "sign", talk: talk(15) }, 0.1, 1.9);
        p("boss3", { expr: "smile", talk: talk(16, t > 27) }, 2.8, 1.3);
        pop("+£", "#36e070", [3.4, 2.4, -3.4], 26.6, 0.8, 1.6);
        break;
      }
      case 8: {
        p("nick", { expr: "whistle", arms: "fists", armK: 0.6 }, HOLE_X - 1.6, 3.4, 0.0);
        dust(4, [HOLE_X, HY(holeDepth(t)) + 0.2, 3.2], 29.8, 2.2, 1.0);
        break;
      }
      case 9: {
        p("nick", { cheque: "BONUS", board: "cheque", expr: "laugh", talk: talk(17, t > 33.1) }, 0.9, 1.8);
        p("boss1", { expr: "grin", arms: "clap", armK: Math.abs(Math.sin(t * 9)), talk: talk(18, t < 33.1) }, -0.6, 1.5);
        p("boss2", { expr: "smile_closed", arms: "clap", armK: Math.abs(Math.sin(t * 9 + 1)) }, 2.4, 1.2);
        for (let i = 0; i < 6; i++) { const u = clamp01((t - EV.bonus) / 0.8); if (u > 0) fx({ key: "spark", draw: spark, p: [0.9 + Math.cos(i) * u * 1.4, 1.6 + Math.sin(i * 2) * u * 0.8, -0.6], size: 0.25 * (1 - u), op: 1 }); }
        break;
      }
      case 10: {
        const k = t > EV.quake - 0.1;
        p("p2", { expr: k ? "shock" : "yawn", arms: k ? "up" : undefined, talk: talk(31, k) }, -1.0, 1.4); p("p0", { expr: k ? "aah" : "smile", arms: k ? "shrug" : undefined }, 0.9, 0.6); p("p4", { expr: k ? "shock" : "bored" }, 2.2, -3.5);
        if (k) { dust(8, [-3.5, 3, -6], EV.hits, 4, 1.4); dust(6, [3.5, 4, -12], EV.hits + 0.2, 4, 1.4); for (let i = 0; i < 6; i++) { const u = (t - EV.hits - i * 0.12) / 0.8; if (u > 0 && u < 1) fx({ key: "tile", draw: (g, w) => { g.fillStyle = "#4a5260"; g.fillRect(w * 0.2, w * 0.35, w * 0.6, w * 0.3); }, p: [(i % 2 ? 3.6 : -3.6), 6.5 - u * u * 6.5, -2 - i * 2.4], size: 0.5, rot: u * 6 }); } }
        break;
      }
      case 11: {
        pitRing(19, 1);
        p("nick", { expr: "shock", arms: "up", armK: 1 }, 3.4, -5.2, 0, { s: 1 });
        pop("CRASH!", "#ff3b30", [7.6, 3.0, -8.6], EV.crashes, 1.6, 1.0);
        break;
      }
      case 12: {
        p("nick", { cheque: "BUY ALL", board: "sign", expr: after(EV.doesnt) ? "shock" : "yell", talk: talk(20, t < EV.bounce + 0.4) }, 1.4, -2.9);
        pitRing(21, after(EV.doesnt) ? 0.3 : 0.8);
        pop("?!", "#ffd23a", [1.4, 2.6, -2.9], EV.doesnt, 0.8);
        break;
      }
      case 13: {
        p("nick", { expr: after(EV.m827) ? "shock" : "nervous", arms: after(EV.million) ? "up" : undefined }, HOLE_X + 1.0, 1.9, -12.0);
        break;
      }
      case 14: {
        p("boss1", { expr: "shock", arms: "up" }, -1.2, 5.6); p("boss2", { expr: "aah", arms: "up" }, 1.4, 5.8);
        if (after(EV.more)) { dust(10, [0, 0.4, 4.4], EV.more, 12, 1.5); }
        break;
      }
      case 15: {
        if (t < EV.caught) walk("nick", { expr: "nervous" }, [-7, 1.2], [3.0, 1.2], 48.85, EV.caught - 48.85, { expr: "shock" }, 0, "run");
        else p("nick", { expr: "shock", arms: "up", armK: 1 }, 3.0, 1.2);
        if (t < EV.caught - 0.3) { p("cop1", { expr: "stern" }, 5.2, 0.4); p("cop2", { expr: "stern" }, 4.6, 2.4); }
        else { walk("cop1", { expr: "stern" }, [5.2, 0.4], [4.0, 0.8], EV.caught - 0.3, 0.35); walk("cop2", { expr: "stern", talk: talk(22, t > EV.airport) }, [4.6, 2.4], [3.9, 1.9], EV.caught - 0.3, 0.35); }
        walk("p4", {}, [-9, -2.5], [-2, -3], 48.9, 3.5); p("p7", { expr: after(EV.caught) ? "aah" : "bored" }, -4.4, -1.6);
        pop("!", "#ffd23a", [3.0, 2.6, 1.2], EV.caught, 0.8);
        break;
      }
      case 16: {
        p("nick", { expr: t > EV.called ? "dazed" : "sad", arms: "cross", armK: 1 }, 3.0, 1.2); p("cop1", { expr: "stern" }, 4.0, 0.8); p("cop2", { expr: "stern", talk: talk(23, t < 54.4) }, 3.9, 1.9);
        break;
      }
      case 17: {
        const D = holeDepth(t);
        p("nick", { expr: t > EV.quitting ? "nervous" : "sad", look: -1 }, HOLE_X - 0.2, 3.0, HY(D));
        p("boss1", { expr: after(EV.admitting) ? "stern" : "neutral", talk: talk(24, t > EV.admitting) }, HOLE_X + 0.4, 3.9, 0.0); p("boss2", { expr: "stern" }, HOLE_X + 1.6, 3.7, 0.0);
        break;
      }
      case 18: {
        const D = holeDepth(t);
        p("nick", { cheque: "BET MORE", board: "sign", expr: after(EV.betmore) ? "grin" : "nervous", talk: talk(25, t > EV.betmore - 0.3) }, HOLE_X - 0.2, 3.0, HY(D));
        if (after(EV.betmore)) dust(10, [HOLE_X, HY(D) + 0.2, 3.0], EV.betmore, 4, 1.2);
        break;
      }
      case 19: {
        p("nick", { expr: after(EV.nobody) ? "wink" : "grin", talk: talk(26, t < EV.nobody), arms: after(EV.nobody) ? "cross" : undefined, armK: 1 }, HOLE_X + 0.2, 3.0, HY(holeDepth(t)));
        break;
      }
      case 20: {
        p("old1", { prop: "sack", expr: "smile", talk: talk(27, t < 66.6) }, 1.0, 1.4); p("yank", { expr: after(EV.buy) ? "laugh" : "grin", arms: after(EV.louisiana) ? "up" : undefined, armK: 0.7, talk: talk(28, t > 66.6) }, 2.5, 0.9);
        break;
      }
      case 21: {
        p("buyer", { expr: "smile_closed", talk: talk(29, t < EV.pound2 - 0.4) }, -0.7, 4.7); p("boss1", { expr: after(EV.pound2) ? "sad" : "nervous" }, 0.9, 4.6);
        break;
      }
      case 22: {
        p("mate", { cheque: "-£20,000", board: "sign", expr: after(EV.mistake2) ? "nervous" : "sad", talk: talk(30, t > 71.0 && t < 72.6) }, -3.6, -0.6);
        break;
      }
      case 23: {
        p("nick", { expr: "grin", arms: "up", armK: 0.6 }, HOLE_X - 0.4, 3.0, HY(holeDepth(t)));
        for (let i = 0; i < 8; i++) { const u = ((t - 72.75) * 0.5 + i / 8) % 1; fx({ key: "spark", draw: spark, p: [HOLE_X + (hh(i, 1) - 0.5) * 3.6, -2.2 + (hh(i, 2) - 0.5) * 1.8, HOLE_Z0 + 0.6], size: 0.3 * Math.sin(u * Math.PI), op: 1 }); }
        break;
      }
    }
    void PASSERS; void canvasTex;
  }
}

/** the shaft's depth by story time (m) */
export function holeDepth(t: number) {
  if (t < 14.95) return 3;
  if (t < 28.5) return 6;
  if (t < 41.55) return 6 + 3 * smooth((t - 28.5) / 3.7);
  if (t < 57.1) return 9 + 15 * smooth((t - 41.8) / 5);
  if (t < EV.betmore) return 24;
  if (t < 72.75) return 24 + 3 * easeOut((t - EV.betmore) / 0.6);
  return 27;
}
function priceBoardDraw(g: CanvasRenderingContext2D, w: number, h: number, t: number, crash: number) {
  g.fillStyle = "#0b0d10"; g.fillRect(0, 0, w, h);
  const rows: [string, number][] = [["NIKKEI 225", 19.2], ["JGB 10Y", 0.3], ["EURO YEN", 0.1], ["NK MAR95", 19.1], ["NK JUN95", 19.0], ["SGX BOND", -0.2]];
  g.font = FONT(800, h / 9); g.textBaseline = "middle";
  rows.forEach(([nm, v], i) => {
    const y = h * (0.12 + i * 0.152), down = crash > 0.02 && i !== 1 && i !== 5, wob = Math.sin(t * 3 + i * 2) * 20;
    g.fillStyle = "#ffb020"; g.textAlign = "left"; g.fillText(nm, w * 0.03, y);
    const val = v * 1000 - (down ? crash * (900 + i * 70) : 0) + wob;
    g.fillStyle = "#e9e3c8"; g.textAlign = "right"; g.fillText(Math.abs(val).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ","), w * 0.66, y);
    const ch = down ? -crash * (900 + i * 70) : 20 + wob;
    g.fillStyle = ch < 0 ? "#ff3b30" : "#36e070"; g.fillText((ch < 0 ? "▼ " : "▲ ") + Math.abs(ch).toFixed(0), w * 0.97, y);
  });
  g.fillStyle = "rgba(0,0,0,0.35)"; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5); for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1.5, h);
}
function deskScreen(g: CanvasRenderingContext2D, w: number, h: number, typed: string, blink: boolean, entering: boolean) {
  g.fillStyle = "#06140a"; g.fillRect(0, 0, w, h); g.fillStyle = "#36e070"; g.textAlign = "left"; g.textBaseline = "middle";
  g.font = FONT(800, h * 0.08); g.fillText(entering ? "NEW ERROR ACCOUNT" : "ERROR ACCOUNT", w * 0.07, h * 0.16);
  g.fillRect(w * 0.07, h * 0.24, w * 0.86, 3);
  g.font = FONT(800, h * 0.08); g.fillText("ACCOUNT NO:", w * 0.07, h * 0.4);
  g.font = FONT(900, h * 0.26); g.fillStyle = "#ffd23a"; g.fillText(typed + (blink && typed.length < 5 ? "_" : ""), w * 0.07, h * 0.64);
  g.font = FONT(800, h * 0.065); g.fillStyle = "#36e070"; g.fillText("STATUS: HIDDEN", w * 0.07, h * 0.88);
  g.fillStyle = "rgba(0,0,0,0.25)"; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
}
function holeSignDraw(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = "#b8141c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffd23a"; g.lineWidth = 16; g.strokeRect(14, 14, w - 28, h - 28);
  g.font = FONT(800, h * 0.15); g.fillStyle = "#ffe9a6"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SECRET ACCOUNT", w / 2, h * 0.22);
  const gr = g.createLinearGradient(0, h * 0.35, 0, h * 0.85); gr.addColorStop(0, "#fff2b0"); gr.addColorStop(1, "#d9a12a");
  g.font = FONT(900, h * 0.5); g.fillStyle = gr; g.fillText("88888", w / 2, h * 0.64);
}
function counterDraw(g: CanvasRenderingContext2D, w: number, h: number, v: number) {
  g.fillStyle = "#16161c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ff3b30"; g.lineWidth = 14; g.strokeRect(12, 12, w - 24, h - 24);
  g.font = FONT(800, h * 0.14); g.fillStyle = "#ff8a80"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("HOLE IN ACCOUNT 88888", w / 2, h * 0.22);
  g.font = FONT(900, h * 0.3); g.fillStyle = "#ff3b30"; g.fillText("-£" + v.toLocaleString("en-GB"), w / 2, h * 0.62);
}
