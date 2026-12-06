// Water + X-ray set pieces in the stadium: pop-up sprinkler heads with rotor jets of droplets (CPU particles), a wet
// sheen over the pitch, the X-ray slab (a 3 m square of pitch lifted out: turf, sand root zone with the irrigation
// lateral and the heating pipes, gravel with the perforated drain, subsoil; real-looking layers + glowing hologram
// edges, the part being talked about lit up), the glowing pipe grids drawn over the whole pitch, the 3 mm water
// sheet, the 20-tonne water cube, and a second ball for the dry / wet lanes.
import * as THREE from "three";
import { ctex, rng } from "./paint";
import { NOINK } from "./ink";
import { twoTone } from "./shade";
import { SPRINKLERS, SLAB, PITCH } from "./story";
import { ballMesh } from "./balls";

const TAU = Math.PI * 2;
const ADD = (c: string, o = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
const dotTex = () => ctex("waterDot", 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(220,240,255,0.7)"); gr.addColorStop(1, "rgba(200,230,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const sheenTex = () => ctex("wetSheen", 1024, 1024, (g, r) => {
  g.fillStyle = "#000000"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) { const a = r(); g.fillStyle = `rgba(230,245,255,${0.15 + 0.7 * a * a})`; g.fillRect(r() * 1024, r() * 1024, 1 + a * 3, 1 + a * 2); }
  for (let i = 0; i < 60; i++) { g.strokeStyle = "rgba(200,230,255,0.12)"; g.lineWidth = 6 + r() * 10; g.beginPath(); const x = r() * 1024, y = r() * 1024; g.moveTo(x, y); g.quadraticCurveTo(x + 60, y + 30, x + 140, y + r() * 40); g.stroke(); }
});
const layerTex = (k: "sand" | "gravel" | "soil") => ctex("layer_" + k, 256, 256, (g, r) => {
  const base = k === "sand" ? "#d8b878" : k === "gravel" ? "#8f8f92" : "#6a4a32";
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const n = k === "gravel" ? 260 : 2400;
  for (let i = 0; i < n; i++) {
    const x = r() * 256, y = r() * 256, s = k === "gravel" ? 4 + r() * 9 : 1 + r() * 2;
    g.fillStyle = k === "gravel" ? ["#a7a7aa", "#76767a", "#b9b9bc", "#5f5f63"][Math.floor(r() * 4)] : r() < 0.5 ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)";
    g.beginPath(); g.ellipse(x, y, s, s * 0.8, r() * 3, 0, TAU); g.fill();
  }
  if (k === "sand") { g.strokeStyle = "rgba(90,140,60,0.6)"; g.lineWidth = 2; for (let i = 0; i < 70; i++) { const x = r() * 256; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, 40, x - 8, 70, x + r() * 10, 60 + r() * 120); g.stroke(); } } // grass roots
});
const grassTex = () => ctex("slabGrass", 256, 256, (g, r) => {
  g.fillStyle = "#3f9a3a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) { g.strokeStyle = r() < 0.5 ? "#59b84a" : "#2f7c2c"; g.lineWidth = 2; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 6 - r() * 6); g.stroke(); }
});

export class Sprinklers {
  heads: THREE.Mesh[] = []; private pts: THREE.Points; private pos: Float32Array; private alpha: Float32Array;
  private N = 420;
  constructor(G: THREE.Group) {
    const headM = twoTone(new THREE.MeshLambertMaterial({ color: "#2b2f3a" }));
    for (const [x, z] of SPRINKLERS) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.22, 12).translate(0, 0.11, 0), headM);
      h.position.set(x, -0.2, z); G.add(h); this.heads.push(h);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12), twoTone(new THREE.MeshLambertMaterial({ color: "#3fa0e0" }))); cap.position.y = 0.22; h.add(cap);
    }
    const n = SPRINKLERS.length * this.N;
    this.pos = new Float32Array(n * 3); this.alpha = new Float32Array(n);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    const m = new THREE.PointsMaterial({ map: dotTex(), size: 0.085, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(0.9, 0.97, 1.1), fog: false });
    this.pts = new THREE.Points(g, m); this.pts.frustumCulled = false; this.pts.layers.set(NOINK); G.add(this.pts);
    // mist: big soft sprites drifting round each head
    const nm = SPRINKLERS.length * 26; this.mpos = new Float32Array(nm * 3);
    const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(this.mpos, 3));
    this.mist = new THREE.Points(mg, new THREE.PointsMaterial({ map: dotTex(), size: 2.6, sizeAttenuation: true, transparent: true, opacity: 0.16, depthWrite: false, color: new THREE.Color(0.95, 0.98, 1.0), fog: false }));
    this.mist.frustumCulled = false; this.mist.layers.set(NOINK); G.add(this.mist);
  }
  private mist: THREE.Points; private mpos: Float32Array;
  /** pop 0..1 (heads rise out of the turf), spray 0..1; rotor jets sweep, droplets fly parabolas and fall */
  update(t: number, pop: number, spray: number) {
    SPRINKLERS.forEach((_, i) => { this.heads[i].position.y = -0.2 + 0.24 * pop; });
    const P = this.pos, life = 1.25, v = 11.5, el = 0.42;
    for (let i = 0; i < SPRINKLERS.length; i++) {
      const [x0, z0] = SPRINKLERS[i];
      for (let k = 0; k < this.N; k++) {
        const j = (i * this.N + k) * 3, age = ((t + k * (life / this.N)) % life), born = t - age;
        const sweep = born * 0.9 + i * 1.7 + (k % 3) * 0.04, vh = v * Math.cos(el) * (0.55 + 0.45 * ((k * 7919) % 13) / 13);
        const vy = v * Math.sin(el), x = x0 + Math.cos(sweep) * vh * age, z = z0 + Math.sin(sweep) * vh * age, y = 0.24 + vy * age - 4.9 * age * age;
        const on = spray > (k / this.N) && y > 0;
        P[j] = x; P[j + 1] = on ? y : -50; P[j + 2] = z;
      }
    }
    (this.pts.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.pts.visible = spray > 0.01; this.mist.visible = spray > 0.01;
    (this.mist.material as THREE.PointsMaterial).opacity = 0.16 * spray;
    for (let i = 0; i < SPRINKLERS.length; i++) for (let k = 0; k < 26; k++) {
      const j = (i * 26 + k) * 3, a = k * 2.4 + t * 0.3, rr = 1.5 + (k % 7) * 1.4;
      this.mpos[j] = SPRINKLERS[i][0] + Math.cos(a) * rr; this.mpos[j + 1] = 0.5 + (k % 4) * 0.35 + 0.15 * Math.sin(t + k); this.mpos[j + 2] = SPRINKLERS[i][1] + Math.sin(a) * rr;
    }
    (this.mist.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.pts.material as THREE.PointsMaterial).opacity = 0.85;
  }
}

const edgeLines = (geo: THREE.BufferGeometry, color: string) => {
  const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  l.layers.set(NOINK); return l;
};
const pipe = (pts: THREE.Vector3[], r: number, color: string) => {
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 10, false), ADD(color, 0.95));
  m.layers.set(NOINK); m.renderOrder = 6; return m;
};

export type SlabParts = { root: THREE.Group; layers: { g: THREE.Group; y0: number; k: string; edge: THREE.LineSegments; mat: THREE.MeshLambertMaterial }[]; parts: Record<string, THREE.Mesh[]>; hole: THREE.Mesh; drops: THREE.Points; dropPos: Float32Array };

/** the X-ray slab: layer heights in display metres (vertical x3 for readability), lifted per frame */
export const buildSlab = (G: THREE.Group): SlabParts => {
  const root = new THREE.Group(); root.position.set(SLAB[0], 0, SLAB[2]); G.add(root);
  const W = 3.0, defs: { k: string; h: number; tex?: THREE.Texture; col: string; edge: string }[] = [
    { k: "turf", h: 0.12, tex: grassTex(), col: "#ffffff", edge: "#7dff9a" },
    { k: "sand", h: 0.9, tex: layerTex("sand"), col: "#ffffff", edge: "#ffd23a" },
    { k: "gravel", h: 0.42, tex: layerTex("gravel"), col: "#ffffff", edge: "#c9ced6" },
    { k: "soil", h: 0.5, tex: layerTex("soil"), col: "#ffffff", edge: "#c08a64" },
  ];
  const layers: SlabParts["layers"] = [];
  let y = 0;
  for (const d of defs) {
    y -= d.h;
    const g = new THREE.Group(), geo = new THREE.BoxGeometry(W, d.h, W).translate(0, d.h / 2, 0);
    const mat = twoTone(new THREE.MeshLambertMaterial({ map: d.tex, color: d.col, transparent: true, opacity: 1 }));
    const mesh = new THREE.Mesh(geo, mat); g.add(mesh);
    const edge = edgeLines(geo, d.edge); g.add(edge);
    g.position.y = y; root.add(g); layers.push({ g, y0: y, k: d.k, edge, mat });
  }
  // parts inside the layers (in each layer's local frame)
  const L = (k: string) => layers.find((l) => l.k === k)!.g;
  const parts: Record<string, THREE.Mesh[]> = { pipes: [], heat: [], drain: [], head: [] };
  const lat = pipe([new THREE.Vector3(-W / 2 - 0.4, 0.45, 0.6), new THREE.Vector3(W / 2 + 0.4, 0.45, 0.6)], 0.07, "#4fc8ff"); L("sand").add(lat); parts.pipes.push(lat);
  const riser = pipe([new THREE.Vector3(0, 0.45, 0.6), new THREE.Vector3(0, 0.9, 0.6), new THREE.Vector3(0, 1.05, 0.6)], 0.04, "#4fc8ff"); L("sand").add(riser); parts.pipes.push(riser);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.24, 12), ADD("#7fe0ff", 1)); head.position.set(0, 0.06, 0.6); head.layers.set(NOINK); L("turf").add(head); parts.head.push(head);
  for (let i = 0; i < 6; i++) { const z = -1.2 + i * 0.42, hp = pipe([new THREE.Vector3(-W / 2 - 0.3, 0.72, z), new THREE.Vector3(W / 2 + 0.3, 0.72, z)], 0.035, "#ff9a3a"); L("sand").add(hp); parts.heat.push(hp); }
  const drain = pipe([new THREE.Vector3(-0.2, 0.2, -W / 2 - 0.5), new THREE.Vector3(0.2, 0.2, W / 2 + 0.5)], 0.11, "#c9f0ff"); L("gravel").add(drain); parts.drain.push(drain);
  // the glowing outline of the hole it came from
  const hole = new THREE.Mesh(new THREE.RingGeometry(0, 1, 4, 1).rotateZ(Math.PI / 4).rotateX(-Math.PI / 2).scale(W * 0.71, 1, W * 0.71), new THREE.MeshBasicMaterial({ color: "#0b1a2e", fog: false }));
  hole.position.set(SLAB[0], 0.02, SLAB[2]); hole.layers.set(NOINK); G.add(hole);
  const holeEdge = edgeLines(new THREE.BoxGeometry(W, 0.01, W), "#7fe0ff"); holeEdge.position.set(SLAB[0], 0.025, SLAB[2]); G.add(holeEdge); hole.add(new THREE.Object3D()); (hole as unknown as { edge: THREE.LineSegments }).edge = holeEdge;
  // water drops trickling down through the root zone
  const nd = 160, dp = new Float32Array(nd * 3);
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const drops = new THREE.Points(dg, new THREE.PointsMaterial({ map: dotTex(), size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(0.5, 0.9, 1.4), fog: false }));
  drops.frustumCulled = false; drops.layers.set(NOINK); root.add(drops);
  root.visible = false; hole.visible = false; holeEdge.visible = false;
  return { root, layers, parts, hole, drops, dropPos: dp };
};

/** glowing grid lines over the whole pitch: the sprinkler mains (cyan) or the heating pipes (orange) */
export const gridOverlay = (G: THREE.Group, kind: "water" | "heat") => {
  const { hw, hl } = PITCH, pts: number[] = [];
  if (kind === "water") {
    const xs = [-22, 0, 22];
    for (const x of xs) pts.push(x, 0.05, -hl - 4, x, 0.05, hl + 4);
    pts.push(-hw - 3, 0.05, -hl - 4, -hw - 3, 0.05, hl + 4, hw + 3, 0.05, -hl - 4, hw + 3, 0.05, hl + 4, -hw - 3, 0.05, -hl - 4, hw + 3, 0.05, -hl - 4, -hw - 3, 0.05, hl + 4, hw + 3, 0.05, hl + 4);
    for (const z of [-36, -12, 12, 36]) pts.push(-hw - 3, 0.05, z, hw + 3, 0.05, z);
  } else for (let x = -hw; x <= hw; x += 1.2) pts.push(x, 0.05, -hl, x, 0.05, hl);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const m = new THREE.LineBasicMaterial({ color: new THREE.Color(kind === "water" ? "#4fc8ff" : "#ff9a3a").multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const l = new THREE.LineSegments(g, m); l.layers.set(NOINK); l.visible = false; G.add(l);
  // a soft glow band under the lines (wide translucent strips) so they read from the air
  const band = new THREE.Group();
  if (kind === "water") for (const x of [-22, 0, 22]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2 * hl + 8).rotateX(-Math.PI / 2), ADD("#2a8fd0", 0.45)); s.position.set(x, 0.04, 0); s.layers.set(NOINK); band.add(s); }
  else { const s = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, 2 * hl).rotateX(-Math.PI / 2), ADD("#ff6a20", 0.22)); s.position.y = 0.04; s.layers.set(NOINK); band.add(s); }
  band.visible = false; G.add(band);
  return { lines: l, band };
};

export type WaterParts = { spr: Sprinklers; sheen: THREE.Mesh; slab: SlabParts; wgrid: ReturnType<typeof gridOverlay>; hgrid: ReturnType<typeof gridOverlay>; sheet: THREE.Mesh; cube: THREE.Group; ball2: THREE.Mesh };
export const buildWater = (G: THREE.Group): WaterParts => {
  const spr = new Sprinklers(G);
  const sh = sheenTex(); sh.repeat.set(10, 15);
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(2 * PITCH.hw + 3, 2 * PITCH.hl + 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: sh, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.5 }));
  sheen.position.y = 0.02; sheen.layers.set(NOINK); sheen.renderOrder = 3; G.add(sheen);
  const slab = buildSlab(G);
  const wgrid = gridOverlay(G, "water"), hgrid = gridOverlay(G, "heat");
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(2 * PITCH.hw, 0.6, 2 * PITCH.hl).translate(0, 0.3, 0), ADD("#2a8fd0", 0.35));
  sheet.layers.set(NOINK); sheet.visible = false; G.add(sheet); sheet.add(edgeLines(new THREE.BoxGeometry(2 * PITCH.hw, 0.6, 2 * PITCH.hl).translate(0, 0.3, 0), "#7fe0ff"));
  // the 20-tonne cube: 21.4 m^3 -> a 2.78 m cube of water
  const cube = new THREE.Group(), s = 2.78, cg = new THREE.BoxGeometry(s, s, s).translate(0, s / 2, 0);
  const water = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: ctex("cubeCaustic", 256, 256, (g, r) => { g.fillStyle = "#1d6fb8"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(160,220,255,0.55)"; g.lineWidth = 3; for (let i = 0; i < 40; i++) { g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.bezierCurveTo(x + 30, y - 20, x + 50, y + 30, x + 80, y + r() * 20); g.stroke(); } }), transparent: true, opacity: 0.78, depthWrite: false, fog: false }));
  water.layers.set(NOINK); cube.add(water); cube.add(edgeLines(cg, "#bfefff"));
  const top = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), ADD("#bfefff", 0.35)); top.position.y = s + 0.005; top.layers.set(NOINK); cube.add(top);
  cube.position.set(1.8, 0, -0.6); cube.visible = false; G.add(cube);
  const ball2 = ballMesh("six", 0.17, 20); ball2.visible = false; G.add(ball2);
  // the irrigation valve box at the touchline: riveted steel, a big pressure gauge, a red valve wheel, pipes into the turf
  {
    const vb = new THREE.Group(), steel = twoTone(new THREE.MeshPhongMaterial({ color: "#3d5a4a", specular: "#8a9a90", shininess: 40 }));
    vb.add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.15, 0.65).translate(0, 0.575, 0), steel));
    vb.add(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 0.72).translate(0, 1.19, 0), steel));
    const rivetM = twoTone(new THREE.MeshPhongMaterial({ color: "#5d7a6a", specular: "#cfd8d0", shininess: 60 }));
    for (let i = 0; i < 9; i++) for (const y of [0.08, 1.07]) { const rv = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), rivetM); rv.position.set(-0.45 + i * 0.1125, y, 0.33); vb.add(rv); }
    for (let j = 0; j < 8; j++) for (const x of [-0.47, 0.47]) { const rv = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), rivetM); rv.position.set(x, 0.15 + j * 0.12, 0.33); vb.add(rv); }
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.3, 48), new THREE.MeshBasicMaterial({ map: ctex("pressureGauge", 512, 512, (g) => {
      g.fillStyle = "#f3ead2"; g.beginPath(); g.arc(256, 256, 250, 0, TAU); g.fill(); g.lineWidth = 22; g.strokeStyle = "#2a2d35"; g.stroke();
      g.strokeStyle = "#2fa04a"; g.lineWidth = 26; g.beginPath(); g.arc(256, 256, 190, Math.PI * 1.55, Math.PI * 1.95); g.stroke();
      g.strokeStyle = "#16161c"; for (let k = 0; k <= 50; k++) { const a = Math.PI * 0.75 + (k / 50) * Math.PI * 1.5, r0 = k % 5 ? 200 : 180; g.lineWidth = k % 5 ? 3 : 7; g.beginPath(); g.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); g.lineTo(256 + Math.cos(a) * 222, 256 + Math.sin(a) * 222); g.stroke(); }
      g.fillStyle = "#16161c"; g.font = "800 46px Inter, DejaVu Sans, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      for (let k = 0; k <= 10; k += 2) { const a = Math.PI * 0.75 + (k / 10) * Math.PI * 1.5; g.fillText(String(k), 256 + Math.cos(a) * 140, 256 + Math.sin(a) * 140); }
      g.font = "800 34px Inter, DejaVu Sans, sans-serif"; g.fillText("BAR", 256, 350);
      const na = Math.PI * 0.75 + 0.62 * Math.PI * 1.5; g.strokeStyle = "#d4161c"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(na) * 175, 256 + Math.sin(na) * 175); g.stroke();
      g.fillStyle = "#2a2d35"; g.beginPath(); g.arc(256, 256, 22, 0, TAU); g.fill();
    }) }));
    face.position.set(0, 0.7, 0.335); face.layers.set(NOINK); vb.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.035, 10, 40), twoTone(new THREE.MeshPhongMaterial({ color: "#c9a24a", specular: "#fff2c0", shininess: 80 }))); rim.position.set(0, 0.7, 0.34); vb.add(rim);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 24), twoTone(new THREE.MeshPhongMaterial({ color: "#d4161c", specular: "#ffb0b0", shininess: 50 }))); wheel.rotation.y = Math.PI / 2; wheel.position.set(0.62, 0.6, 0); vb.add(wheel);
    for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6), wheel.material); sp.rotation.x = (k / 3) * Math.PI; sp.position.copy(wheel.position); vb.add(sp); }
    const pm = twoTone(new THREE.MeshPhongMaterial({ color: "#2f62c9", specular: "#a0c0ff", shininess: 50 }));
    vb.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 12).rotateZ(Math.PI / 2).translate(0.75, 0.6, 0), pm));
    vb.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 12).translate(1.05, 0.3, 0), pm));
    vb.position.set(5.6, 0, -16.9); vb.rotation.y = -0.5; G.add(vb);
  }
  void rng;
  return { spr, sheen, slab, wgrid, hgrid, sheet, cube, ball2 };
};
