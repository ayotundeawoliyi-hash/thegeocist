// The ball-pit world: one desert set (sets.ts) posed per frame from the shot list, plus the story props: ducks on the
// balls, the newspaper cartoon, chemistry molecules over the rival's lake, the sun, steam, picture frames, alarm light.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildWorld, setFill, setTrucks, World0, RW, RD } from "./sets";
import { CAST, LAB, CREW } from "./cast";
import { addDetail } from "./details";
import { Cast2D, Who } from "../apple/cards";
import { inkAll, mat, mesh, box, ctex, txt, TAU } from "../apple/lib";
import { Pen, bodyFront } from "../nato/toon";
import { FPS, shotAt, U, ease, out3, anchor, SUNLOOK, Shot, carX } from "./story";

const who = (k: string): Who => k.startsWith("lab") ? LAB(+k.slice(3)) : k.startsWith("crew") ? CREW(+k.slice(4)) : CAST[k];

// ---------------- the newspaper + its cartoon (Captain Ball Pit in a swimsuit, diving in) ----------------
const cartoon = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = "#f7f2e4"; g.fillRect(x, y, w, h);
  // ball pit
  for (let j = 0; j < 7; j++) for (let i = 0; i < 16; i++) { const bx = x + 10 + i * (w / 15) + (j % 2) * 14, by = y + h - 18 - j * 26 + Math.sin(i * 3 + j) * 3; g.fillStyle = "#18181c"; g.beginPath(); g.arc(bx, by, 17, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.arc(bx - 5, by - 6, 4, 0, TAU); g.fill(); }
  // splash of balls
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.3, d = 60 + (i % 3) * 30; g.fillStyle = "#18181c"; g.beginPath(); g.arc(x + w / 2 + Math.cos(a) * d, y + h - 200 + Math.sin(a) * d, 13, 0, TAU); g.fill(); }
  // the diver: our engineer in a red swimsuit, arms up, head-first
  g.translate(x + w / 2, y + h - 210); g.rotate(Math.PI * 0.92); g.scale(0.42, 0.42); g.translate(-300, -560);
  bodyFront(new Pen(g), { jacket: "#e2453c", pants: "#e2453c", boots: "#ffe2c2", hat: "cap", cap: "#f2c230", hair: "#3a2a20" }, { expr: "grin", mode: "stand", arms: { kind: "up", k: 0.2 }, seed: 3 });
  g.restore();
  g.strokeStyle = "#1d1d24"; g.lineWidth = 6; g.strokeRect(x, y, w, h);
};
const paperTex = () => ctex("bl_paper", 1024, 1460, (g, r) => {
  g.fillStyle = "#f1ecdd"; g.fillRect(0, 0, 1024, 1460);
  txt(g, "THE DESERT DAILY", 512, 92, 92, "#1d1d24", { w: 900, fam: "serif" });
  g.fillStyle = "#1d1d24"; g.fillRect(40, 150, 944, 8); g.fillRect(40, 166, 944, 3);
  txt(g, "CAPTAIN BALL PIT?", 512, 250, 104, "#1d1d24", { w: 900 });
  txt(g, "$34 MILLION ON TOYS", 512, 340, 52, "#c8201c", { w: 800 });
  cartoon(g, 80, 400, 864, 620);
  for (let c = 0; c < 3; c++) for (let l = 0; l < 13; l++) { g.fillStyle = "rgba(40,40,50,0.35)"; g.fillRect(70 + c * 300, 1060 + l * 28, 260 - (l % 4 === 3 ? 90 : r() * 30), 10); }
});

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#fff0d8", 2.6);
  hemi = new THREE.HemisphereLight("#bcdcff", "#c9965e", 0.9);
  w: World0; cast = new Cast2D(this.root); dofScale = 2.0;
  private env?: THREE.Texture;
  ducks: THREE.Group[] = []; qm: THREE.Sprite; paper: THREE.Group; sunS: THREE.Sprite; mol: THREE.Group; mols: { br: THREE.Mesh; cl: THREE.Mesh[]; o: THREE.Mesh[]; beams: THREE.Mesh[] };
  poison: THREE.InstancedMesh; steam: THREE.InstancedMesh; rframe: THREE.Group; alarm: THREE.PointLight; truck0: number[];
  constructor() {
    this.w = buildWorld(this.root);
    const g = this.w.g; addDetail(g);
    // ducks on the balls
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Group(); d.position.set([1.4, 2.7, 0.6][i], 1.0, [10.2, 10.9, 11.4][i]); d.rotation.y = [0.6, -0.5, 2.4][i]; g.add(d);
      const Y = mat("#f7d23a", 0.5); mesh(new THREE.SphereGeometry(0.32, 18, 12), Y, 0, 0.26, 0, d).scale.set(1, 0.8, 1.3);
      const head = new THREE.Group(); head.position.set(0, 0.62, 0.3); d.add(head);
      mesh(new THREE.SphereGeometry(0.2, 16, 12), Y, 0, 0, 0, head); mesh(new THREE.ConeGeometry(0.08, 0.2, 10).rotateX(Math.PI / 2), mat("#f08a2c", 0.5), 0, -0.03, 0.24, head);
      for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.04, 8, 6), mat("#18181c", 0.3), s * 0.1, 0.06, 0.15, head);
      mesh(new THREE.ConeGeometry(0.12, 0.2, 8).rotateX(-Math.PI / 2.4), Y, 0, 0.36, -0.4, d);
      this.ducks.push(d);
    }
    this.qm = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex("bl_q", 128, 128, (gg) => { gg.clearRect(0, 0, 128, 128); txt(gg, "?", 64, 70, 110, "#ffffff", { w: 900, ol: 12, olc: "#2b2b33" }); }), depthWrite: false })); this.qm.scale.set(0.7, 0.7, 1); g.add(this.qm);
    // the newspaper on a stand
    this.paper = new THREE.Group(); this.paper.position.set(-40, 0, 40); g.add(this.paper);
    const pm = new THREE.MeshStandardMaterial({ map: paperTex(), roughness: 0.9 });
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(4.2, 6.0, 0.05), [mat("#efeadc"), mat("#efeadc"), mat("#efeadc"), mat("#efeadc"), pm, mat("#efeadc")]); sheet.position.y = 3.4; sheet.rotation.x = -0.06; sheet.castShadow = true; this.paper.add(sheet);
    for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), mat("#6a4a2a", 0.7), s * 1.6, 1.0, -0.4, this.paper).rotation.x = 0.2;
    // the sun
    this.sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex("bl_sun", 256, 256, (gg) => { const gr = gg.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.28, "#fff6c8"); gr.addColorStop(0.45, "rgba(255,214,120,0.7)"); gr.addColorStop(1, "rgba(255,190,90,0)"); gg.fillStyle = gr; gg.fillRect(0, 0, 256, 256); }), color: new THREE.Color(3, 3, 3), depthWrite: false, fog: false }));
    this.sunS.position.set(...SUNLOOK); this.sunS.scale.set(40, 40, 1); g.add(this.sunS);
    // chemistry over the rival's lake: bromide (orange), chlorine (green), sunlight beams, bromate (red, 3 oxygens)
    this.mol = new THREE.Group(); this.mol.position.set(140, 4, 0); g.add(this.mol);
    const br = mesh(new THREE.SphereGeometry(0.8, 28, 20), mat("#e07a2a", 0.3), 0, 0, 0, this.mol);
    const clm = mat("#5ac85a", 0.3), om = mat("#e2261c", 0.3, 0, { emissive: new THREE.Color("#5a0000"), emissiveIntensity: 0.6 }, "o");
    const cl = [0, 1].map((i) => mesh(new THREE.SphereGeometry(0.55, 24, 16), clm, 0, 0, 0, this.mol));
    const o = [0, 1, 2].map(() => mesh(new THREE.SphereGeometry(0.5, 24, 16), om, 0, 0, 0, this.mol));
    const beams = [0, 1, 2].map((i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 14, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 1.0), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })); b.position.set(-2 + i * 2, 8, -1); b.rotation.z = 0.35; this.mol.add(b); return b; });
    this.mols = { br, cl, o, beams };
    this.poison = new THREE.InstancedMesh(new THREE.SphereGeometry(0.4, 14, 10), om, 160); g.add(this.poison);
    this.steam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false, roughness: 1 }), 140); this.steam.castShadow = false; g.add(this.steam);
    // picture frames: the rival's framed contract, the boss's framed cartoon (on the office wall)
    const frame = (p: THREE.Object3D, tex: THREE.Texture, w: number, h: number) => { const f = new THREE.Group(); p.add(f); const G = mat("#e0a826", 0.3, 0.7); box(f, w + 0.24, 0.12, 0.1, G, 0, h / 2 + 0.06, 0, 0.03); box(f, w + 0.24, 0.12, 0.1, G, 0, -h / 2 - 0.06, 0, 0.03); box(f, 0.12, h, 0.1, G, w / 2 + 0.06, 0, 0, 0.03); box(f, 0.12, h, 0.1, G, -w / 2 - 0.06, 0, 0, 0.03); const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })); pl.position.z = 0.02; f.add(pl); return f; };
    const contract = ctex("bl_contract", 512, 640, (gg) => { gg.fillStyle = "#fbf6e8"; gg.fillRect(0, 0, 512, 640); txt(gg, "WATER", 256, 90, 64, "#1d1d24", { w: 900 }); txt(gg, "CONTRACT", 256, 160, 64, "#1d1d24", { w: 900 }); txt(gg, "20 YEARS", 256, 240, 44, "#2f6fd0", { w: 800 }); for (let l = 0; l < 8; l++) { gg.fillStyle = "rgba(40,40,50,0.3)"; gg.fillRect(70, 300 + l * 30, 372 - (l % 3) * 40, 9); } gg.fillStyle = "#c8a226"; gg.beginPath(); gg.arc(380, 560, 46, 0, TAU); gg.fill(); });
    this.rframe = frame(g, contract, 0.9, 1.15); this.rframe.position.set(140.75, 2.15, 17.05); this.rframe.rotation.set(-0.1, 0.05, 0.05);
    const office = g.children.find((c) => c instanceof THREE.Group && c.position.x === RW / 2 + 9 && c.position.z === RD / 2 + 4)!;
    const cf = frame(office, ctex("bl_cartoon", 640, 480, (gg) => cartoon(gg, 0, 0, 640, 480)), 1.5, 1.12); cf.position.set(1.0, 1.95, 1.68); cf.userData.cartoon = true;
    this.alarm = new THREE.PointLight("#ff2a1a", 0, 18, 1.6); this.alarm.position.set(140, 4.5, 19); g.add(this.alarm);
    this.truck0 = this.w.trucks.map((tr) => tr.g.position.z);
    inkAll(g, 0.0028);
    this.root.add(this.sun, this.sun.target, this.hemi);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 4;
  }
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    if (!this.env) { const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture; }
    scene.environment = this.env; (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.5;
    scene.background = null; scene.fog = new THREE.Fog("#f2dcbc", 260, 1300);
    const t = f / FPS, S = shotAt(f), u = U(S, t), c = S.cam(u, t);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll ?? 0); cam.fov = c.fov; cam.near = 0.1; cam.far = 3000; cam.updateProjectionMatrix();
    const L = new THREE.Vector3(...c.look), az = -40 * Math.PI / 180, el = 42 * Math.PI / 180, R = S.shadowR ?? 24;
    this.sun.position.set(L.x + Math.sin(az) * Math.cos(el) * 120, L.y + Math.sin(el) * 120, L.z + Math.cos(az) * Math.cos(el) * 120); this.sun.target.position.copy(L);
    const sc = this.sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 320; sc.updateProjectionMatrix();
    this.dofScale = S.dof ?? 2.0;
    this.story(S, t, u);
    for (const p of S.pose?.(t) ?? []) this.cast.add({ who: who(p.who), key: p.who, x: p.at[0], y: p.at[1], z: p.at[2], s: (p.s ?? 1.4) * 0.78, P: p.pose, t: p.t ?? t, dir: p.dir });
    cam.updateMatrixWorld(); this.cast.flush(cam);
    return L;
  }
  private story(S: Shot, t: number, u: number) {
    const W = this.w, k = S.key;
    // balls + trucks (moved to the rival's lake for the ending)
    const off = S.rival ? 140 : 0;
    W.balls.position.x = off; W.stream.position.x = 0;
    W.trucks.forEach((tr, i) => { tr.g.position.x = [-12, 0, 12][i] + off; tr.g.position.z = this.truck0[i] + (k === "order" ? 26 * (1 - out3((t - S.a) / 2.2)) : 0); });
    setFill(W, Math.max(0, Math.min(1, S.fill?.(t) ?? 0)));
    setTrucks(W, S.tilt?.(t) ?? 0, t, !!S.tilt);
    if (S.rival) W.stream.position.x = 0;
    // the rival's car on the road
    W.car.visible = ["drive", "black", "radio", "ballpit"].includes(k);
    if (W.car.visible) { W.car.position.set(k === "drive" ? carX(t) : 5, 0, 38); W.car.rotation.y = Math.PI; }
    // board: day counter
    const day = k === "board" ? 0 : k === "day30" ? Math.min(30, 19 + Math.floor(ease((t - S.a) / 1.0) * 11)) : 19;
    W.drawBoard(day, 0);
    // ducks + question mark
    const dk = k === "ducks"; this.ducks.forEach((d, i) => { d.visible = dk; d.children[1].rotation.z = dk ? 0.35 * Math.sin(t * 2.2 + i * 2) : 0; d.position.y = 1.0 + 0.04 * Math.sin(t * 3 + i); });
    this.qm.visible = dk && t > S.a + 0.5; this.qm.position.set(1.4, 2.1 + 0.08 * Math.sin(t * 4), 10.2);
    // the sun: brighter on its own shots
    this.sunS.visible = ["sun", "glare", "chem", "poison", "evap"].includes(k); this.sunS.scale.setScalar(k === "sun" ? 60 + 6 * Math.sin(t * 2) : 40);
    // the rival's lake: chemistry, poison, steam
    const chem = k === "chem", m = this.mols; this.mol.visible = chem || k === "poison";
    if (this.mol.visible) {
      const tB = anchor("bromide", S.a - 1), tC = anchor("chlorine", S.a - 1), tS = anchor("sunlight", S.a - 1), tT = anchor("bromate", S.a - 1);
      const merge = chem ? ease((t - tT + 0.6) / 0.6) : 1;
      m.br.position.set(0, -3 + 3 * out3((t - tB + 0.3) / 0.8) + 0.15 * Math.sin(t * 2), 0); m.br.scale.setScalar(chem ? Math.max(0.001, out3((t - tB + 0.3) / 0.5)) : 1);
      m.cl.forEach((c, i) => { const s = i ? 1 : -1, kk = chem ? out3((t - tC + 0.2) / 0.8) : 1; c.position.set(s * (5 - 3.4 * kk) * (1 - merge) + s * 6 * merge, 0.4 * i, 0); c.scale.setScalar(Math.max(0.001, kk * (1 - merge))); });
      m.beams.forEach((b, i) => { const kk = chem ? ease((t - tS + 0.2) / 0.5) : 1; b.visible = kk > 0.01; (b.material as THREE.MeshBasicMaterial).opacity = 0.5 * kk * (0.8 + 0.2 * Math.sin(t * 8 + i)); });
      m.o.forEach((o, i) => { const a = (i / 3) * TAU + t * 0.8; o.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15 * 0.6, Math.sin(a) * 0.9); o.scale.setScalar(Math.max(0.001, merge)); });
      (m.br.material as THREE.MeshStandardMaterial).color.set(merge > 0.5 ? "#b0201a" : "#e07a2a");
    }
    const pz = k === "poison" ? ease((t - S.a) / (S.b - S.a)) : 0; this.poison.visible = pz > 0;
    if (this.poison.visible) { const M = new THREE.Matrix4(); for (let i = 0; i < 160; i++) { const x = 140 + ((i * 37) % 40) - 20, z = ((i * 53) % 28) - 14, sh = i / 160 < pz ? 1 : 0; M.compose(new THREE.Vector3(x, 1.0 + 0.6 * Math.abs(Math.sin(t * 2 + i)), z), new THREE.Quaternion(), new THREE.Vector3(sh, sh, sh).addScalar(0.0001)); this.poison.setMatrixAt(i, M); } this.poison.instanceMatrix.needsUpdate = true; }
    this.steam.visible = k === "evap";
    if (this.steam.visible) { const M = new THREE.Matrix4(); for (let i = 0; i < 140; i++) { const ph = (t * 0.22 + i * 0.618) % 1, x = 140 + ((i * 31) % 42) - 21 + Math.sin(t + i) * 0.6, z = ((i * 47) % 30) - 15, s = 0.6 + ph * 2.4; M.compose(new THREE.Vector3(x, 0.8 + ph * 9, z), new THREE.Quaternion(), new THREE.Vector3(s, s * 0.8, s)); this.steam.setMatrixAt(i, M); } this.steam.instanceMatrix.needsUpdate = true; (this.steam.material as THREE.MeshStandardMaterial).opacity = 0.3; }
    W.rival.water.color.set(k === "poison" || k === "failed" ? "#4fae9a" : "#3fc0d8");
    // the rival's ribbon is cut at "mayor"
    W.rival.ribbon.visible = !(k === "ribbon" && t > anchor("mayor", S.a) + 0.15) && !["chem", "poison", "evap", "failed", "rivalok", "frame", "order", "end", "glare"].includes(k);
    this.rframe.visible = k === "frame";
    this.alarm.intensity = k === "failed" ? 160 * (0.5 + 0.5 * Math.sign(Math.sin(t * 12))) : 0;
  }
}
