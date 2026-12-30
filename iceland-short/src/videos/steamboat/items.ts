// Props for "Why Perfect Boilers Don't Work" (the steamboat short), built in code for three.js in Rick's 3D look:
// clean geometric parts (rounded boxes, turned lathe profiles, cylinders) in flat saturated paint, so the ink pass
// draws a crisp outline round every part. World metres, y up; each builder returns a Group with its base at y = 0.
// The maker on every boiler is the Geocist Heating Co. (tex/maker_plate.png and the crate stencil).
import * as THREE from "three";
import { pbr, box, cyl, mesh, rng, canvasTex } from "../barings/real";
import { K, wood } from "./kitpaint";
import { roundedBox } from "./kit/materials";

// ---------------- textures from steamboat-short/blender/tex (served at tex/) ----------------
const LOADER = new THREE.TextureLoader();
const PENDING: Promise<unknown>[] = [];
const TEXS = new Map<string, THREE.Texture>();
export let TEXBASE = "tex/";
export const setBase = (b: string) => { TEXBASE = b; };
export function img(name: string) {
  let t = TEXS.get(name);
  if (!t) {
    t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEXS.set(name, t);
    const tt = t;
    PENDING.push(LOADER.loadAsync(TEXBASE + name).then((l) => { tt.image = l.image; tt.needsUpdate = true; }));
  }
  return t;
}
export const itemsReady = () => Promise.all(PENDING);

// ---------------- paint ----------------
export const P = {
  brass: K.brass, brassDk: K.brassDk, lead: K.lead, iron: K.iron, ironDk: K.ironDk, brick: K.brick, gold: K.gold,
  wood: (c = "#9a6a3e") => K.oak(c), white: K.white, red: K.red, green: K.green, coal: K.coal, fire: K.fire,
};
const V2 = (r: number, y: number) => new THREE.Vector2(r, y);
/** a turned part: [r, y] pairs bottom to top */
export const lathe = (p: THREE.Object3D, prof: [number, number][], m: THREE.Material, seg = 48, x = 0, y = 0, z = 0) => {
  const o = mesh(new THREE.LatheGeometry(prof.map(([r, h]) => V2(r, h)), seg), m); o.position.set(x, y, z); p.add(o); return o;
};
/** a flat decal (texture with alpha) facing +z */
export const decal = (p: THREE.Object3D, t: THREE.Texture, w: number, h: number, x: number, y: number, z: number, ry = 0, rx = 0, o: { metal?: number; rough?: number } = {}) => {
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, roughness: o.rough ?? 0.5, metalness: o.metal ?? 0, polygonOffset: true, polygonOffsetFactor: -2 });
  const d = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); d.position.set(x, y, z); d.rotation.set(rx, ry, 0, "YXZ"); d.receiveShadow = true; p.add(d); return d;
};
const g = () => new THREE.Group();

// ---------------- the fusible plug (8 cm in life; scale it up for close-ups) ----------------
/** the plug standing on its hex head, lead end up: a bevel-edged brass hex, a washer, a threaded tapering body
 *  with crisp V grooves, a chamfered end and the grey lead core flush in the end face. Height 0.085 m at s = 1 */
export function plug(s = 1) {
  const G = g(), k = 0.1 * s;
  const hex = mesh(new THREE.CylinderGeometry(0.27 * k, 0.27 * k, 0.18 * k, 6), P.brass()); hex.position.y = 0.09 * k; G.add(hex);
  lathe(G, [[0, 0.18], [0.215, 0.18], [0.215, 0.21], [0, 0.21]].map(([r, h]) => [r * k, h * k]) as [number, number][], P.brass(), 40);
  const prof: [number, number][] = [[0, 0.21], [0.17, 0.21], [0.17, 0.245]];
  let y = 0.245; const pitch = 0.058;
  while (y < 0.66) {
    const r = 0.188 - (0.035 * (y - 0.245)) / 0.42;
    prof.push([r - 0.026, y], [r, y + pitch * 0.38], [r, y + pitch * 0.55], [r - 0.026, y + pitch * 0.93]);
    y += pitch;
  }
  prof.push([0.128, y + 0.03], [0.086, y + 0.03], [0.086, y + 0.028], [0, y + 0.028]);
  lathe(G, prof.map(([r, h]) => [r * k, h * k]) as [number, number][], P.brass(), 48);
  lathe(G, [[0, y + 0.031], [0.084, y + 0.031], [0.084, y + 0.02]].map(([r, h]) => [r * k, h * k]) as [number, number][], P.lead(), 32);
  return G;
}

// ---------------- a Western-river boiler, standing outside on the foredeck ----------------
/** the drum lies along z with its front head facing +z; the firebox under the front half (brick sides, an iron
 *  front with two fire doors ajar and the fire glowing round them), the Geocist Heating Co. maker's plate on the
 *  head, a water-gauge glass, a pressure gauge, a steam dome with a safety valve and a brass whistle, and the tall
 *  stack rising from the back. Front head at z = 0, drum centre at y = 1.42 */
export function boiler(o: { L?: number; R?: number; stack?: number; light?: boolean } = {}) {
  const G = g(), L = o.L ?? 4.6, R = o.R ?? 0.62, Y = 1.42;
  const drum = mesh(new THREE.CylinderGeometry(R, R, L, 48), P.iron()); drum.rotation.x = Math.PI / 2; drum.position.set(0, Y, -L / 2); G.add(drum);
  for (const z of [-0.55, -L / 2, -L + 0.55]) { const b = mesh(new THREE.TorusGeometry(R + 0.008, 0.035, 8, 48), P.ironDk()); b.position.set(0, Y, z); G.add(b); }
  const head = mesh(new THREE.CylinderGeometry(R + 0.04, R + 0.04, 0.08, 48), P.ironDk()); head.rotation.x = Math.PI / 2; head.position.set(0, Y, 0.0); G.add(head);
  const face = mesh(new THREE.CylinderGeometry(R - 0.06, R - 0.06, 0.03, 48), P.iron()); face.rotation.x = Math.PI / 2; face.position.set(0, Y, 0.05); G.add(face);
  decal(G, img("maker_plate.png"), 0.6, 0.32, 0, Y + 0.14, 0.072, 0, 0, { metal: 0.7, rough: 0.35 });
  // gauge glass between brass cocks (left of the plate), pressure gauge (right, on a curled pipe)
  for (const yy of [Y - 0.3, Y + 0.18]) { const c = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 12), P.brass()); c.rotation.x = Math.PI / 2; c.position.set(-0.4, yy, 0.1); G.add(c); }
  cyl(G, 0.022, 0.022, 0.44, new THREE.MeshStandardMaterial({ color: "#cfe6f2", roughness: 0.08, transparent: true, opacity: 0.55 }), -0.4, Y - 0.27, 0.13, 12);
  cyl(G, 0.017, 0.017, 0.2, pbr("#3f86c8", { rough: 0.2 }), -0.4, Y - 0.27, 0.13, 10);
  const pg = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 40), P.brass()); pg.rotation.x = Math.PI / 2; pg.position.set(0.36, Y + R + 0.12, 0.06); G.add(pg);
  const dial = canvasTex(256, 256, (c) => {
    c.fillStyle = "#f4eedc"; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill();
    c.strokeStyle = "#2a2a2a"; c.lineWidth = 6;
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + 1.5 * i / 10); c.beginPath(); c.moveTo(128 + 92 * Math.cos(a), 128 + 92 * Math.sin(a)); c.lineTo(128 + 112 * Math.cos(a), 128 + 112 * Math.sin(a)); c.stroke(); }
    c.strokeStyle = "#c62a20"; c.lineWidth = 12; c.beginPath(); c.arc(128, 128, 104, Math.PI * 2.0, Math.PI * 2.25); c.stroke();
    c.strokeStyle = "#1b1b1b"; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 88 * Math.cos(-0.5), 128 + 88 * Math.sin(-0.5)); c.stroke();
    c.fillStyle = "#1b1b1b"; c.beginPath(); c.arc(128, 128, 14, 0, 7); c.fill();
  });
  const dm = new THREE.Mesh(new THREE.CircleGeometry(0.112, 40), new THREE.MeshStandardMaterial({ map: dial, roughness: 0.35 })); dm.position.set(0.36, Y + R + 0.12, 0.092); G.add(dm);
  cyl(G, 0.018, 0.018, 0.16, P.brass(), 0.36, Y + R - 0.06, 0.06, 10);
  // steam dome + safety valve with its lever and ball weight, whistle on a pipe
  lathe(G, [[0.26, 0], [0.26, 0.3], [0.22, 0.38], [0.12, 0.42], [0, 0.43]], P.iron(), 40, 0, Y + R - 0.08, -1.3);
  lathe(G, [[0.05, 0], [0.05, 0.14], [0.08, 0.16], [0.08, 0.2], [0, 0.22]], P.brass(), 24, 0, Y + R + 0.34, -1.3);
  box(G, 0.03, 0.03, 0.62, P.ironDk(), 0, Y + R + 0.52, -1.05, 0.008);
  const ball = mesh(new THREE.SphereGeometry(0.07, 20, 14), P.ironDk()); ball.position.set(0, Y + R + 0.52, -0.76); G.add(ball);
  cyl(G, 0.025, 0.025, 0.5, P.brass(), 0.3, Y + R - 0.05, -2.0, 12);
  lathe(G, [[0.05, 0], [0.055, 0.22], [0.07, 0.24], [0.07, 0.27], [0.03, 0.31], [0, 0.32]], P.brass(), 24, 0.3, Y + R + 0.45, -2.0);
  // firebox: brick sides along the front half, an iron front with brass trim, two pairs of doors
  const fw = 2 * R + 0.36, fz = 2.2;
  box(G, fw, 0.98, fz, P.brick(), 0, 0, -fz / 2 + 0.02, 0.03);
  box(G, fw + 0.06, 1.0, 0.08, P.ironDk(), 0, 0, 0.06, 0.02);
  box(G, fw + 0.1, 0.06, 0.1, P.brass(), 0, 0.98, 0.06, 0.015);
  box(G, fw + 0.1, 0.05, 0.1, P.brass(), 0, 0.03, 0.06, 0.015);
  // two fire-door openings (round-topped), the fire showing through them, the doors swung wide open
  const fireTex = canvasTex(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 190, 10, 128, 170, 170); gr.addColorStop(0, "#fff6c0"); gr.addColorStop(0.35, "#ffc23a"); gr.addColorStop(0.75, "#ff7414"); gr.addColorStop(1, "#b8300c");
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#fff0a0"; for (const [x, h] of [[60, 120], [110, 170], [160, 140], [205, 100]]) { c.beginPath(); c.moveTo(x - 26, 256); c.quadraticCurveTo(x - 10, 256 - h * 0.5, x, 256 - h); c.quadraticCurveTo(x + 12, 256 - h * 0.5, x + 26, 256); c.fill(); }
    c.fillStyle = "#2a1a14"; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(20 + i * 36, 248, 22, 10, 0, 0, 7); c.fill(); }
  });
  const arch = new THREE.Shape(); arch.moveTo(-0.17, 0); arch.lineTo(0.17, 0); arch.lineTo(0.17, 0.24); arch.absarc(0, 0.24, 0.17, 0, Math.PI, false); arch.lineTo(-0.17, 0);
  for (const sx of [-1, 1]) {
    const x = sx * 0.26;
    const op = new THREE.Mesh(new THREE.ShapeGeometry(arch, 16), new THREE.MeshStandardMaterial({ map: fireTex, emissiveMap: fireTex, emissive: "#ffffff", emissiveIntensity: 1.6, roughness: 1 }));
    op.position.set(x, 0.24, 0.105); G.add(op);
    const rim = new THREE.Mesh(new THREE.ShapeGeometry(arch, 16), P.brass()); rim.scale.setScalar(1.14); rim.position.set(x, 0.21, 0.102); G.add(rim);
    const d = new THREE.Group(); d.position.set(x + sx * 0.19, 0.24, 0.12); d.rotation.y = sx * 1.75; G.add(d);
    const dg = new THREE.ExtrudeGeometry(arch, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 16 }); dg.translate(-sx * 0.17, 0, 0);
    const dm = mesh(dg, P.iron()); dm.position.z = -0.015; d.add(dm);
    const kn = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.05, 12), P.brass()); kn.rotation.x = Math.PI / 2; kn.position.set(-sx * 0.29, 0.2, 0.04); d.add(kn);
  }
  box(G, 0.9, 0.12, 0.02, pbr("#141418", { rough: 0.9 }), 0, 0.1, 0.105, 0, false);
  if (o.light !== false) { const f = new THREE.PointLight("#ff8a3a", 0.9, 3.2, 2); f.position.set(0, 0.45, 0.6); G.add(f); }
  // the stack from the back of the drum up into the sky, with a flared crown
  const st = o.stack ?? 8.5;
  box(G, 0.9, 0.9, 0.9, P.ironDk(), 0, Y - 0.2, -L - 0.25, 0.03);
  cyl(G, 0.34, 0.34, st, K.stack(), 0, Y + 0.5, -L - 0.25, 32);
  lathe(G, [[0.34, 0], [0.5, 0.42], [0.5, 0.5], [0.44, 0.5], [0.3, 0.06], [0, 0.06]], K.stack(), 32, 0, Y + 0.5 + st, -L - 0.25);
  const band = mesh(new THREE.TorusGeometry(0.505, 0.03, 8, 40), P.brass()); band.rotation.x = Math.PI / 2; band.position.set(0, Y + 0.5 + st + 0.46, -L - 0.25); G.add(band);
  return G;
}

// ---------------- the miner's gold ----------------
export function ingot(G: THREE.Object3D, x: number, y: number, z: number, ry = 0) {
  const w0 = 0.3, d0 = 0.13, w1 = 0.25, d1 = 0.095, h = 0.075;
  const geo = new THREE.BufferGeometry();
  const v = [[-w0 / 2, 0, -d0 / 2], [w0 / 2, 0, -d0 / 2], [w0 / 2, 0, d0 / 2], [-w0 / 2, 0, d0 / 2], [-w1 / 2, h, -d1 / 2], [w1 / 2, h, -d1 / 2], [w1 / 2, h, d1 / 2], [-w1 / 2, h, d1 / 2]];
  const f = [[0, 1, 2, 3], [7, 6, 5, 4], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]];
  const pos: number[] = []; for (const q of f) for (const i of [q[0], q[1], q[2], q[0], q[2], q[3]]) pos.push(...v[i]);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const o = mesh(geo, P.gold()); o.position.set(x, y, z); o.rotation.y = ry; G.add(o);
  decal(o, img("ingot_stamp.png"), 0.2, 0.075, 0, h + 0.002, 0, 0, -Math.PI / 2, { metal: 0.8, rough: 0.3 });
  return o;
}
export function sack(G: THREE.Object3D, x: number, z: number, s = 1) {
  const S = g(); S.position.set(x, 0, z); S.scale.setScalar(s); G.add(S);
  lathe(S, [[0, 0], [0.12, 0.005], [0.19, 0.05], [0.21, 0.14], [0.19, 0.24], [0.12, 0.31], [0.06, 0.35], [0.05, 0.37], [0.085, 0.42], [0.07, 0.44], [0, 0.44]], K.canvas(), 24);
  const tie = mesh(new THREE.TorusGeometry(0.056, 0.012, 8, 20), K.rope()); tie.rotation.x = Math.PI / 2; tie.position.y = 0.36; S.add(tie);
  decal(S, img("sack_stamp.png"), 0.2, 0.2, 0, 0.16, 0.205, 0, 0, { rough: 0.95 });
  return S;
}
export function gold() {
  const G = g();
  const rows = [4, 3, 2, 1];
  rows.forEach((n, row) => { for (let i = 0; i < n; i++) ingot(G, -0.35 + (i - (n - 1) / 2) * 0.31, row * 0.075, 0.45); });
  sack(G, 0.38, 0.05); sack(G, 0.68, -0.12, 0.9); sack(G, 0.55, 0.28, 0.95);
  const B = strongbox(); B.position.set(-0.55, 0, -0.35); B.rotation.y = 0.25; G.add(B);
  return G;
}

/** the strongbox: an oak chest with iron corner plates, straps and a hasp, its round lid thrown open on the back
 *  hinge, heaped above the rim with gold coins (flat discs, each catching the light) and a bar or two */
export function strongbox() {
  const B = g(), oak = P.wood("#7a4a28"), iron = P.ironDk(), w = 0.62, d = 0.42, h = 0.34;
  box(B, w, h, d, oak, 0, 0, 0, 0.015);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(B, 0.09, h + 0.01, 0.09, iron, sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04), 0.008);
  for (const x of [-0.16, 0.16]) box(B, 0.045, h + 0.012, d + 0.012, iron, x, 0, 0, 0.006);
  box(B, 0.07, 0.1, 0.02, P.brass(), 0, h - 0.13, d / 2 + 0.01, 0.006);
  // the lid: a half drum, hinged at the back edge, open past upright
  const L = new THREE.Group(); L.position.set(0, h, -d / 2); L.rotation.x = -1.9; B.add(L);
  const lg = new THREE.CylinderGeometry(d / 2, d / 2, w, 32, 1, false, 0, Math.PI); lg.rotateZ(Math.PI / 2);
  const oak2 = K.oak("#6e4224").clone(); oak2.side = THREE.DoubleSide; const lid = mesh(lg, oak2); lid.position.set(0, 0, d / 2); L.add(lid);
  const cap = new THREE.CircleGeometry(d / 2, 24, 0, Math.PI);
  for (const sx of [-1, 1]) { const c = mesh(cap.clone().rotateY(Math.PI / 2), oak2); c.position.set(sx * w / 2, 0, d / 2); L.add(c); }
  for (const x of [-0.16, 0.16]) { const st = mesh(new THREE.TorusGeometry(d / 2 + 0.004, 0.012, 6, 24, Math.PI), iron); st.rotation.y = Math.PI / 2; st.position.set(x, 0, d / 2); L.add(st); }
  // the gold: a dome of coins over the rim, plus coins spilled on the floor
  const r = rng(9), coin = new THREE.CylinderGeometry(0.03, 0.03, 0.007, 20), gm = P.gold();
  for (let i = 0; i < 70; i++) {
    const u = (r() - 0.5) * (w - 0.1), v = (r() - 0.5) * (d - 0.1), dome = 0.07 * (1 - (2 * u / w) ** 2) * (1 - (2 * v / d) ** 2);
    const c = mesh(coin, gm); c.position.set(u, h - 0.01 + dome + r() * 0.02, v); c.rotation.set((r() - 0.5) * 0.9, r() * 3, (r() - 0.5) * 0.9); B.add(c);
  }
  for (let i = 0; i < 9; i++) { const c = mesh(coin, gm); c.position.set(0.1 + r() * 0.5, 0.004, d / 2 + 0.05 + r() * 0.25); c.rotation.set((r() - 0.5) * 0.15, r() * 3, (r() - 0.5) * 0.15); B.add(c); }
  ingot(B, 0.08, h + 0.04, 0.02, 0.4);
  return B;
}

// ---------------- the contract on the agent's desk ----------------
export function contractDesk() {
  const G = g();
  box(G, 1.5, 0.05, 0.85, P.wood("#7e4e2c"), 0, 0.74, 0, 0.012);
  for (const sx of [-0.68, 0.68]) for (const sz of [-0.35, 0.35]) cyl(G, 0.035, 0.03, 0.74, P.wood("#6a3f22"), sx, 0, sz, 12);
  box(G, 1.4, 0.1, 0.04, P.wood("#6a3f22"), 0, 0.62, 0.38, 0.01);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshStandardMaterial({ map: img("contract.png"), roughness: 0.75 }));
  paper.rotation.set(-Math.PI / 2, 0, 0.08); paper.position.set(-0.08, 0.792, 0.02); paper.receiveShadow = true; G.add(paper);
  lathe(G, [[0, 0], [0.055, 0], [0.06, 0.05], [0.04, 0.075], [0.025, 0.085], [0.028, 0.1], [0, 0.1]], pbr("#1d2a44", { rough: 0.08 }), 24, 0.45, 0.79, -0.18);
  // a quill: shaft plus a feather vane (flattened, tapered)
  const Q = g(); Q.position.set(0.32, 0.8, 0.12); Q.rotation.set(0, 0.9, -0.12); G.add(Q);
  const sh = mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.3, 8), pbr("#efe6d0")); sh.rotation.z = Math.PI / 2; Q.add(sh);
  const vane = new THREE.Shape(); vane.moveTo(-0.13, 0); vane.quadraticCurveTo(-0.02, 0.05, 0.14, 0.004); vane.quadraticCurveTo(-0.02, -0.03, -0.13, 0);
  const vm = mesh(new THREE.ShapeGeometry(vane, 12), pbr("#f7f3ea", { side: THREE.DoubleSide })); vm.rotation.x = -Math.PI / 2 + 0.2; vm.position.x = 0.02; Q.add(vm);
  return G;
}

// ---------------- the pilot's engine telegraph ----------------
export function telegraph() {
  const G = g();
  lathe(G, [[0.17, 0], [0.17, 0.05], [0.09, 0.1], [0.065, 0.92], [0.1, 0.96], [0, 0.97]], P.brass(), 32);
  const hd = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.13, 48), P.brass()); hd.rotation.x = Math.PI / 2; hd.position.set(0, 1.2, 0); G.add(hd);
  const fm = new THREE.Mesh(new THREE.CircleGeometry(0.235, 48), new THREE.MeshStandardMaterial({ map: img("dial.png"), roughness: 0.4 }));
  fm.position.set(0, 1.2, 0.067); G.add(fm);
  const lev = new THREE.Group(); lev.position.set(0, 1.2, 0.09); lev.rotation.z = -0.5; G.add(lev);
  box(lev, 0.035, 0.34, 0.025, P.brassDk(), 0, 0, 0, 0.01);
  const kb = mesh(new THREE.SphereGeometry(0.04, 16, 12), pbr("#2a1b14", { rough: 0.5 })); kb.position.y = 0.36; lev.add(kb);
  return G;
}

// ---------------- deck props ----------------
const CRATE = () => canvasTex(512, 512, (c) => {
  c.fillStyle = "#2c2a3a"; c.textAlign = "center"; c.font = "bold 92px Georgia, serif"; c.fillText("GEOCIST", 256, 200);
  c.font = "bold 56px Georgia, serif"; c.fillText("HEATING CO.", 256, 276);
  c.font = "bold 40px Georgia, serif"; c.fillText("STEAM COAL", 256, 352);
  c.strokeStyle = "#2c2a3a"; c.lineWidth = 6; c.strokeRect(54, 120, 404, 270);
});
let crateTex: THREE.Texture | null = null;
export function crate(s = 0.7) {
  const G = g(); crateTex ??= CRATE();
  const pine = K.pine();
  const b = mesh(roundedBox(s, s, s, 0.012), pine); b.position.y = s / 2; G.add(b);
  for (const z of [-1, 1]) decal(G, crateTex, s * 0.78, s * 0.78, 0, s / 2, z * (s / 2 + 0.004), z > 0 ? 0 : Math.PI);
  for (const y of [0.04, s - 0.04]) for (const z of [-s / 2, s / 2]) box(G, s + 0.02, 0.07, 0.04, K.oak("#8a5f36"), 0, y - 0.035, z, 0.01);
  for (const x of [-s / 2, s / 2]) box(G, 0.04, s + 0.02, 0.07, K.oak("#8a5f36"), x, -0.01, s / 2, 0.01);
  return G;
}
export function coalPile(n = 30, seed = 7) {
  const G = g(), r = rng(seed), m = P.coal();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.abs((r() + r() + r() - 1.5) * 0.45), s = (0.07 + r() * 0.06) * (1.15 - 0.5 * Math.min(d, 0.8));
    const y = Math.max(0.03, 0.34 * Math.exp(-((d / 0.42) ** 2)) - s * 0.4) + s * 0.4;
    const c = mesh(new THREE.IcosahedronGeometry(s, 0), m); c.position.set(d * Math.cos(a), y, d * Math.sin(a) * 0.8); c.rotation.set(r() * 3, r() * 3, r() * 3); c.scale.set(1, 0.7 + r() * 0.3, 0.8 + r() * 0.2); G.add(c);
  }
  return G;
}
export function shovel() {
  const G = g();
  cyl(G, 0.022, 0.022, 1.0, P.wood("#c58c52"), 0, 0.3, 0, 10);
  const gr = mesh(new THREE.TorusGeometry(0.06, 0.016, 8, 16), P.wood("#c58c52")); gr.position.y = 1.36; G.add(gr);
  box(G, 0.27, 0.34, 0.03, K.iron(), 0, -0.04, 0, 0.01);
  return G;
}
export function barrel(col = "#c08440") {
  const G = g(), H = 0.8, rad = (y: number) => 0.27 + 0.05 * Math.sin((Math.PI * y) / H), prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) { const y = (i / 16) * H; prof.push(new THREE.Vector2(rad(y), y)); }
  const geo = new THREE.LatheGeometry(prof, 40), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 2 * Math.PI * 0.32) / 0.9, (uv.getY(i) * H) / 0.9);
  G.add(mesh(geo, wood({ base: col, metres: 0.9, box: false, width: 0.1, len: 0, nails: false, grain: 1.5, edge: 0.2, seamWidth: 0.011, variation: 0.11 })));
  for (const u of [0.08, 0.25, 0.75, 0.92]) { const y = u * H; G.add(Object.assign(mesh(new THREE.CylinderGeometry(rad(y + 0.027) + 0.008, rad(y - 0.027) + 0.008, 0.054, 40, 1, true), K.ironDk()), {}).translateY(y)); }
  const lid = mesh(new THREE.CylinderGeometry(rad(H) - 0.012, rad(H) - 0.012, 0.02, 28), K.oak("#b87c3c")); lid.position.y = H - 0.02; G.add(lid);
  return G;
}
