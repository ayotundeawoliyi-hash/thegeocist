// Real 3D props for the Zimbabwe short (they stand on tables, floors and benches instead of floating as cards):
// bread loaves on a board, a chalk price board on an easel (live digits), a balance scale that tips, an open safe,
// a glass savings jar that empties, a laptop, stacks of cash bricks, a heap of notes, the 100-trillion note that
// flutters into the bin, and the bank's market chart whose line skyrockets off the screen and explodes.
import * as THREE from "three";
import { ctex } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { Pen } from "./toon";
import { fxPrice, fxZNote, fxBigNote, fxUSD, drawFlag, digit } from "./art";
import { EV, PlaceName, smooth, clamp01 } from "./story";

const lamC = (c: string) => twoTone(new THREE.MeshLambertMaterial({ color: c }));
const lamT = (t: THREE.Texture, side: THREE.Side = THREE.FrontSide) => twoTone(new THREE.MeshLambertMaterial({ map: t, side }));
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
};
const dyn = (w: number, h: number) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { cv, t, key: "" };
};

const breadTex = () => ctex("breadTex", 256, 128, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#9a5a24"); gr.addColorStop(0.5, "#c8843e"); gr.addColorStop(1, "#e0b070");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  for (let k = 0; k < 4; k++) { g.strokeStyle = "#f0d49a"; g.lineWidth = 7; g.beginPath(); g.moveTo(40 + k * 50, 30); g.lineTo(70 + k * 50, 56); g.stroke(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,50,20,0.15)" : "rgba(255,230,180,0.12)"; g.fillRect(r() * 256, r() * 128, 2, 2); }
});
const noteEdge = () => ctex("noteEdge", 256, 128, (g) => {
  g.fillStyle = "#e9e2c4"; g.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 4) { g.fillStyle = y % 8 ? "#d8cfa8" : "#efe8cc"; g.fillRect(0, y, 256, 2); }
  g.fillStyle = "#d98a78"; g.fillRect(104, 0, 48, 128); // paper band
});
const noteTop = () => ctex("noteTopTex2", 512, 256, (g) => { g.scale(2, 2); fxZNote(new Pen(g), 0); });
const heapTex = () => ctex("heapTex", 512, 512, (g) => {
  g.fillStyle = "#e9e2c4"; g.fillRect(0, 0, 512, 512);
  const cols = ["#d98a78", "#8fb0d8", "#d8b86a", "#e9e2c4"];
  for (let i = 0; i < 220; i++) {
    const x = (i * 97) % 512, y = (i * 61) % 512, a = (i % 7) * 0.45;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = "#f1ead0"; g.fillRect(-34, -16, 68, 32); g.fillStyle = cols[i % 4]; g.fillRect(4, -16, 28, 32);
    g.strokeStyle = "rgba(60,40,30,0.5)"; g.lineWidth = 2; g.strokeRect(-34, -16, 68, 32); g.restore();
  }
});

export class Z3 {
  private g: Record<string, THREE.Group> = {};
  private price = dyn(600, 420);
  private chart = dyn(960, 600);
  private beam!: THREE.Group; private pans: THREE.Group[] = [];
  private jarFill!: THREE.Mesh;
  private fallNote!: THREE.Mesh; private paperBall!: THREE.Mesh;
  private heap!: THREE.Mesh;
  private carry!: THREE.Group;
  private door!: THREE.Group;

  constructor(groups: Record<PlaceName, THREE.Group>) {
    const V = groups.village, B = groups.press;
    const grp = (name: string, parent: THREE.Group) => { const o = new THREE.Group(); o.name = name; parent.add(o); this.g[name] = o; return o; };
    const wood = lamC("#a8724a"), dark = lamC("#3a2a20"), steel = lamC("#5d6476"), gold = twoTone(new THREE.MeshPhongMaterial({ color: "#d9b23a", specular: "#fff3c0", shininess: 40 }));

    // ---- market stall: board + three loaves, chalk price board on an easel (both on the table top, y 0.9)
    const stall = grp("stall", V);
    mesh(new THREE.BoxGeometry(0.95, 0.03, 0.42), wood, stall, -0.55, 0.915, -3.95);
    const bread = lamT(breadTex());
    for (const [x, s] of [[-0.86, 1], [-0.55, 1.08], [-0.24, 0.95]] as const) {
      const l = mesh(new THREE.SphereGeometry(1, 28, 18), bread, stall, x, 0.93 + 0.055 * s, -3.95);
      l.scale.set(0.13 * s, 0.075 * s, 0.085 * s); l.rotation.y = 0.15 * x;
    }
    const easel = new THREE.Group(); easel.position.set(0.85, 0.93, -3.95); easel.rotation.x = -0.2; stall.add(easel);
    mesh(new THREE.BoxGeometry(0.68, 0.5, 0.03), dark, easel, 0, 0.26, -0.015);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.44), new THREE.MeshBasicMaterial({ map: this.price.t, color: new THREE.Color(0.95, 0.95, 0.95) }));
    face.position.set(0, 0.26, 0.002); face.layers.set(NOINK); easel.add(face);
    const leg = mesh(new THREE.BoxGeometry(0.04, 0.5, 0.03), dark, stall, 0.85, 1.16, -4.12); leg.rotation.x = 0.35;

    // ---- balance scale in the square (shots 4-5): base, post, tipping beam, hanging pans with notes
    const sc = grp("scale", V); sc.position.set(0, 0, 0.3);
    mesh(new THREE.BoxGeometry(0.55, 0.08, 0.45), wood, sc, 0, 0.04, 0);
    mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.5, 12), gold, sc, 0, 0.83, 0);
    this.beam = new THREE.Group(); this.beam.position.set(0, 1.58, 0); sc.add(this.beam);
    mesh(new THREE.BoxGeometry(1.4, 0.045, 0.045), gold, this.beam);
    mesh(new THREE.SphereGeometry(0.05, 12, 8), gold, sc, 0, 1.58, 0);
    const zn = lamT(noteTop(), THREE.DoubleSide), usd = lamT(ctex("usdTex2", 800, 360, (g) => { g.scale(2, 2); fxUSD(new Pen(g)); }), THREE.DoubleSide);
    for (const s of [-1, 1]) {
      const pan = new THREE.Group(); sc.add(pan); this.pans.push(pan);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + 0.5, bot = new THREE.Vector3(Math.cos(a) * 0.19, -0.46, Math.sin(a) * 0.19), len = bot.length();
        const str = mesh(new THREE.CylinderGeometry(0.005, 0.005, len, 5), dark, pan, bot.x / 2, bot.y / 2, bot.z / 2);
        str.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bot.clone().normalize());
      }
      mesh(new THREE.SphereGeometry(0.018, 8, 6), gold, pan, 0, 0, 0); // the hook at the beam end
      mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.04, 24), gold, pan, 0, -0.47, 0);
      const n = mesh(new THREE.PlaneGeometry(0.3, 0.14), s < 0 ? zn : usd, pan, 0, -0.445, 0); n.rotation.x = -Math.PI / 2;
    }

    // ---- open safe (shot 8) on the bank floor: five-sided box, a shelf, the door swung open
    const sf = grp("safe", B); sf.position.set(-2.75, 0, -1.2);
    const sm = lamC("#4a5060"), inner = lamC("#1d2028");
    mesh(new THREE.BoxGeometry(0.9, 1.1, 0.06), sm, sf, 0, 0.55, -0.37);
    for (const x of [-0.42, 0.42]) mesh(new THREE.BoxGeometry(0.06, 1.1, 0.8), sm, sf, x, 0.55, 0);
    mesh(new THREE.BoxGeometry(0.9, 0.06, 0.8), sm, sf, 0, 1.07, 0); mesh(new THREE.BoxGeometry(0.9, 0.06, 0.8), sm, sf, 0, 0.03, 0);
    mesh(new THREE.BoxGeometry(0.78, 0.98, 0.02), inner, sf, 0, 0.55, -0.33);
    mesh(new THREE.BoxGeometry(0.78, 0.03, 0.66), inner, sf, 0, 0.55, -0.02);
    this.door = new THREE.Group(); this.door.position.set(0.45, 0, 0.4); sf.add(this.door);
    mesh(new THREE.BoxGeometry(0.9, 1.1, 0.07), lamC("#6a7182"), this.door, -0.45, 0.55, 0.0);
    mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20).rotateX(Math.PI / 2), lamC("#c9ccd2"), this.door, -0.45, 0.6, 0.05);

    // ---- savings jar on the bench (shot 15): glass, a stack of notes inside that empties, wooden lid
    const jr = grp("jar", V); jr.position.set(6.55, 0.5, -8.05);
    const glass = twoTone(new THREE.MeshPhongMaterial({ color: "#cfe8f0", transparent: true, opacity: 0.35, specular: "#ffffff", shininess: 80, depthWrite: false }));
    const gl = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 24, 1, true), glass, jr, 0, 0.15, 0); gl.castShadow = false; gl.layers.set(NOINK);
    mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.04, 24), wood, jr, 0, 0.32, 0);
    this.jarFill = mesh(new THREE.CylinderGeometry(0.095, 0.095, 1, 20).translate(0, 0.5, 0), lamT(noteEdge()), jr, 0, 0.005, 0);

    // ---- the collector's laptop on the counter (shot 20)
    const lp = grp("laptop", B); lp.position.set(-0.1, 0.82, -0.5);
    mesh(new THREE.BoxGeometry(0.44, 0.02, 0.3), steel, lp, 0, 0.01, 0);
    const lid = new THREE.Group(); lid.position.set(0, 0.02, -0.15); lid.rotation.x = 0.22; lp.add(lid);
    mesh(new THREE.BoxGeometry(0.44, 0.3, 0.015), lamC("#22242e"), lid, 0, 0.15, 0);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), new THREE.MeshBasicMaterial({ map: ctex("laptopScreen", 520, 340, (g) => {
      g.fillStyle = "#f4f6fb"; g.fillRect(0, 0, 520, 340);
      g.save(); g.translate(30, 40); g.scale(0.25, 0.25); fxBigNote(new Pen(g)); g.restore();
      for (let i = 0; i < 5; i++) { g.fillStyle = "#f2c230"; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 7 : 16, a = (k * Math.PI) / 5 - Math.PI / 2; g.lineTo(60 + i * 40 + Math.cos(a) * r, 250 + Math.sin(a) * r); } g.fill(); }
      g.fillStyle = "#2f8a4f"; g.fillRect(330, 228, 150, 50);
    }), color: new THREE.Color(1.1, 1.1, 1.1) }));
    scr.position.set(0, 0.15, 0.009); scr.layers.set(NOINK); lid.add(scr);

    // ---- the 100 trillion note fluttering into the bin (shot 18)
    this.fallNote = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.33), lamT(ctex("bigNoteSmallHD", 1600, 660, (g) => fxBigNote(new Pen(g))), THREE.DoubleSide));
    this.fallNote.castShadow = true; V.add(this.fallNote);
    const ballG = new THREE.IcosahedronGeometry(0.13, 2);
    { const p = ballG.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.35 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } ballG.computeVertexNormals(); }
    this.paperBall = mesh(ballG, lamT(ctex("bigNoteSmallHD", 1600, 660, (g) => fxBigNote(new Pen(g)))), V, -3.2, 1.3, 4.2); this.paperBall.visible = false; this.g.fall = new THREE.Group(); this.g.fall.add(new THREE.Object3D());

    // ---- a heap of notes the official is buried in (shot 12)
    this.heap = mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lamT(heapTex()), B, 0.6, 0, -0.6);
    // ---- cash bricks: a stack on the counter (shots 2-3) and the stack the woman carries (shot 14)
    const brickM = [lamT(noteEdge()), lamT(noteEdge()), lamT(noteTop()), lamT(noteTop()), lamT(noteEdge()), lamT(noteEdge())];
    const bricks = (parent: THREE.Group, rows: number, cols: number) => {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) mesh(new THREE.BoxGeometry(0.2, 0.08, 0.1), brickM as unknown as THREE.Material, parent, (c - (cols - 1) / 2) * 0.21 + (r % 2) * 0.03, 0.04 + r * 0.082, 0);
    };
    const counter = grp("counterCash", B); counter.position.set(-0.75, 0.82, -0.45); bricks(counter, 5, 2);
    this.carry = grp("carry", V); bricks(this.carry, 6, 2);

    // ---- the bank's market chart on the wall (shots 1-3)
    const ch = grp("chart", B); ch.position.set(-1.35, 2.05, -2.37);
    mesh(new THREE.BoxGeometry(2.05, 1.33, 0.05), lamC("#22242e"), ch, 0, 0, -0.01);
    const cf = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.2), new THREE.MeshBasicMaterial({ map: this.chart.t, color: new THREE.Color(1.15, 1.15, 1.15) }));
    cf.position.z = 0.02; cf.layers.set(NOINK); ch.add(cf);
    for (const o of Object.values(this.g)) o.visible = false;
    void smooth;
  }

  private drawPrice(n: number) {
    const key = String(n); if (this.price.key === key) return; this.price.key = key;
    const g = this.price.cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 600, 420); fxPrice(new Pen(g), n); this.price.t.needsUpdate = true;
  }
  /** the market chart: Zimbabwe dollars per US dollar, flat for years, then straight up and off the screen */
  private drawChart(u: number, boom: number) {
    const key = `${Math.round(u * 60)}|${Math.round(boom * 10)}`; if (this.chart.key === key) return; this.chart.key = key;
    const g = this.chart.cv.getContext("2d")!, W = 960, H = 600;
    g.fillStyle = "#0f1a2a"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(120,160,200,0.18)"; g.lineWidth = 2;
    for (let x = 80; x < W; x += 80) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, H - 60); g.stroke(); }
    for (let y = 60; y < H - 40; y += 70) { g.beginPath(); g.moveTo(70, y); g.lineTo(W - 30, y); g.stroke(); }
    g.strokeStyle = "#c9d4e0"; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 30); g.lineTo(70, H - 60); g.lineTo(W - 30, H - 60); g.stroke();
    drawFlag(g, "ZIM", 90, 50, 90, 60);
    const yAt = (x: number) => { const k = (x - 0.55) / 0.45; return x < 0.55 ? 0.05 + 0.06 * x : 0.08 + 1.4 * Math.max(0, k) ** 3.2; };
    const xs = Math.min(1, u * 1.0);
    g.strokeStyle = "#ff5a3a"; g.lineWidth = 9; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath();
    let tip: [number, number] = [70, H - 60];
    for (let i = 0; i <= 120; i++) {
      const x = (i / 120) * xs, y = yAt(x), px = 70 + x * (W - 110), py = H - 60 - y * (H - 100);
      if (py < -40) { tip = [px, -40]; g.lineTo(px, -40); break; }
      tip = [px, py]; i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.stroke();
    if (boom <= 0) { g.fillStyle = "#ffd84a"; g.beginPath(); g.arc(tip[0], Math.max(12, tip[1]), 12, 0, Math.PI * 2); g.fill(); }
    if (boom > 0) { // the line breaks through the top of the screen: a cracked, flashing frame and a spray of sparks
      g.fillStyle = `rgba(255,220,120,${(0.5 * (1 - boom)).toFixed(3)})`; g.fillRect(0, 0, W, H);
      g.strokeStyle = "#ffe9a0"; g.lineWidth = 6;
      for (let k = 0; k < 9; k++) { const a = Math.PI * (0.05 + 0.9 * (k / 8)), r0 = 20, r1 = 60 + 220 * boom; g.beginPath(); g.moveTo(tip[0] + Math.cos(a) * r0, 10 + Math.sin(a) * r0); g.lineTo(tip[0] + Math.cos(a) * r1, 10 + Math.sin(a) * r1); g.stroke(); }
      const c = "#ffe27a"; let x = 110; // 35 000 000 000 000 000 on the readout
      for (const d of [3, 5, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0]) { if (d < 0) { x += 10; continue; } digit(g, d, x, H - 170, 28, 54, c); x += 36; }
    }
    // a US dollar for scale in the corner
    g.save(); g.translate(W - 170, H - 150); g.scale(0.3, 0.3); fxUSD(new Pen(g)); g.restore();
    this.chart.t.needsUpdate = true;
  }

  /** pose for shot id at time t; `carryAt` = where the woman of shot 14 holds her bricks (world, local to the village) */
  update(id: number, t: number, carryAt?: [number, number, number]) {
    const show = (name: string, on: boolean) => { this.g[name].visible = on; };
    show("stall", [10, 13, 16].includes(id)); show("scale", id === 4 || id === 5); show("safe", id === 8); show("jar", id === 15);
    show("laptop", id === 20); show("counterCash", id === 2 || id === 3); show("chart", id <= 3); show("carry", id === 14 && !!carryAt);
    this.heap.visible = id === 12; this.fallNote.visible = id === 18; this.paperBall.visible = false;
    if ([10, 13, 16].includes(id)) {
      const n = id === 10 ? (t < EV.higher - 0.07 ? 1 : t < EV.higher + 0.45 ? 2 : 5)
        : id === 13 ? [5, 9, 15, 30][EV.change.filter((c) => t > c - 0.07).length]
        : Math.min(8192, 2 ** Math.max(0, Math.floor((t - EV.doubling0 + 0.3) / 0.33)));
      this.drawPrice(n);
    }
    if (id === 4 || id === 5) {
      const tilt = id === 5 ? -1 : -smooth((t - EV.worthMore + 0.1) / 0.5), a = tilt * 0.3;
      this.beam.rotation.z = -a;
      this.pans.forEach((p, i) => { const s = i ? 1 : -1; p.position.set(s * 0.68 * Math.cos(a), 1.58 - s * 0.68 * Math.sin(a), 0); });
    }
    if (id === 8) this.door.rotation.y = -1.9 * smooth((t - 20.6) / 0.6);
    if (id === 15) { const fill = 1 - smooth((t - EV.vanish + 0.2) / 1.6); this.jarFill.scale.set(1, Math.max(0.001, 0.25 * fill), 1); this.jarFill.visible = fill > 0.01; }
    if (id === 12) { const g = 0.55 + 0.45 * smooth((t - EV.evenMore + 0.2) / 0.6); this.heap.scale.set(1.35 * g, 0.75 * g, 0.85 * g); }
    if (id === 18) {
      const crumple = 56.35, drop = clamp01((t - crumple) / 0.4);
      this.paperBall.visible = t >= crumple;
      this.fallNote.visible = t < crumple;
      if (t >= crumple) { this.paperBall.position.set(-3.2, 1.28 - 0.75 * drop * drop, 4.2); this.paperBall.rotation.set(t * 6, t * 4, 0); }
      const u = smooth((t - 55.0) / 1.35), end: [number, number, number] = [-3.2, 1.3, 4.2], st: [number, number, number] = [-4.6, 3.4, 3.6];
      this.fallNote.position.set(st[0] + (end[0] - st[0]) * u + 0.3 * Math.sin(u * 7) * (1 - u), st[1] + (end[1] - st[1]) * u, st[2] + (end[2] - st[2]) * u);
      this.fallNote.rotation.set(-0.25 - 0.35 * u + 0.2 * Math.sin(t * 3), 0.35 * Math.sin(t * 2.3), 0.4 * Math.sin(t * 4) * (1 - u));
    }
    if (id === 14 && carryAt) this.carry.position.set(...carryAt);
    if (id <= 3) {
      const u = clamp01((t - 2.6) / 1.9), boom = clamp01((t - (EV.quadrillion + 0.12)) / 0.6);
      this.drawChart(u, id >= 2 ? (t > EV.quadrillion + 0.12 ? Math.max(0.05, boom) : 0) : 0);
    }
  }
}
