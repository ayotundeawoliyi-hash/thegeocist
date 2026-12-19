// set module "paris": the real Paris on the Seine (cream Haussmann blocks with zinc mansards, gas lamps on the quay,
// the river mirroring the lights) and the Eiffel Tower across the water (a lattice tower).
//  - 1918: the windows go dark building by building, then the lamps ("Paris turns off its lights")
//  - after the war: the engineer walks the quay with his crate of bulbs (golden hour); night: the city lights up
//  - 250,000 bulbs race up the tower's edges; the vertical letters A-U-T-O-S light one by one (a giant car ad)
import * as THREE from "three";
import { SetModule, pp, ck, cl, lerp } from "../core";
import type { Act } from "../cast";
import { facadeTex, glow, B, Bs, cyl, mesh, std, stdMap, lit, ctex, rng, Batch, LAT } from "../wwkit";
import { sticker, channelTex, panel, tree, paveTex, rep } from "../../drive/kit";

const TZ = -300, TH = 160, SC = TH / 300;                   // the tower: z, height (m), scale vs the real 300 m
const tw = (y: number) => 62.5 * SC * Math.exp(-(y / SC) / 80) + 1.2 * SC;    // half-width of the tower at height y
const WATER = -3, NQ = -40, FQ = -130;                      // water level, near / far quay lines (z)

// ---------------- textures ----------------
const latticeTex = () => ctex("fp_lattice", 512, 2048, (g) => {
  g.clearRect(0, 0, 512, 2048); g.strokeStyle = "#ffffff"; g.lineCap = "square";
  const arch = (u: number, v: number) => { const vv = 1 - v; if (vv > 0.155) return false; const a = 0.2 * Math.sqrt(Math.max(0, 1 - Math.pow(vv / 0.155, 2))); return Math.abs(u - 0.5) < a; };
  // leg edges
  g.lineWidth = 22; g.beginPath(); g.moveTo(8, 0); g.lineTo(8, 2048); g.moveTo(504, 0); g.lineTo(504, 2048); g.stroke();
  // girders + X bracing (density per row), skipping the arch
  const rows = 64; for (let i = 0; i < rows; i++) { const y0 = (i / rows) * 2048, y1 = ((i + 1) / rows) * 2048, v = y0 / 2048;
    g.lineWidth = i % 8 === 0 ? 14 : 5; if (!arch(0.5, v + 0.5 / rows)) { g.beginPath(); g.moveTo(0, y0); g.lineTo(512, y0); g.stroke(); }
    const n = 6; for (let k = 0; k < n; k++) { const x0 = (k / n) * 512, x1 = ((k + 1) / n) * 512; if (arch((k + 0.5) / n, v + 0.5 / rows)) continue; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.moveTo(x1, y0); g.lineTo(x0, y1); g.stroke(); } }
  // the arch rim
  g.lineWidth = 16; g.beginPath(); for (let k = 0; k <= 40; k++) { const vv = (k / 40) * 0.155, a = 0.2 * Math.sqrt(Math.max(0, 1 - Math.pow(vv / 0.155, 2))); g.lineTo(512 * (0.5 - a), 2048 * (1 - vv)); }
  for (let k = 40; k >= 0; k--) { const vv = (k / 40) * 0.155, a = 0.2 * Math.sqrt(Math.max(0, 1 - Math.pow(vv / 0.155, 2))); g.lineTo(512 * (0.5 + a), 2048 * (1 - vv)); } g.stroke();
});
const waterTex = () => ctex("fp_water", 512, 512, (g, r) => { g.fillStyle = "#8a9cc0"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.12})`; g.fillRect(r() * 512, r() * 512, 20 + r() * 60, 2); } });
const zincTex = () => ctex("fp_zinc", 256, 256, (g) => { g.fillStyle = "#5c6a80"; g.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 16) { g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x, 0, 3, 256); } });
const stoneTex = () => ctex("fp_quay", 512, 256, (g, r) => { g.fillStyle = "#cdbb98"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "rgba(90,70,50,0.35)"; g.lineWidth = 3;
  for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); for (let x = (y / 32) % 2 ? 0 : 32; x < 512; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } }
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(80,60,40,${r() * 0.08})`; g.fillRect(r() * 512, r() * 256, 10 + r() * 30, 6 + r() * 14); } });

// ---------------- a Haussmann block ----------------
type Bld = { m: THREE.MeshStandardMaterial; x: number; z: number; w: number; h: number; refl?: THREE.Sprite };
function haus(p: THREE.Object3D, x: number, z: number, w: number, h: number, d: number, seed: number, ry: number, shop: boolean): Bld {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const cols = Math.max(3, Math.round(w / 2.8)), floors = Math.max(5, Math.round(h / 3.4));
  const m = new THREE.MeshStandardMaterial({ map: facadeTex(100 + seed, cols, floors, shop ? "shop" : "stone", false), emissiveMap: facadeTex(100 + seed, cols, floors, shop ? "shop" : "stone", true), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0, roughness: 0.85 });
  const side = std(["#dccaa6", "#d4c09c", "#e2d2b2"][seed % 3], 0.9);
  const b = mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, m, side], 0, h / 2, -d / 2, g); b.userData.ink = 0.0022;
  // zinc mansard + dormers + chimneys
  const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(-d / 2 + 2.2, 3.6); sh.lineTo(d / 2 - 2.2, 3.6); sh.lineTo(d / 2, 0); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); rg.translate(0, 0, -w / 2); rg.rotateY(Math.PI / 2);
  const zt = zincTex(); zt.wrapS = zt.wrapT = THREE.RepeatWrapping; const roof = mesh(rg, stdMap(zt, { roughness: 0.6 }), 0, h, -d / 2, g); roof.userData.ink = 0.002;
  for (let k = 0; k < cols; k++) { const dx = -w / 2 + (k + 0.5) * (w / cols); Bs(g, 1.0, 1.4, 1.2, std("#e8dcc0"), dx, h + 0.6, -1.0, 0.05); B(g, 0.6, 0.8, 0.05, std("#2c3446", 0.3), dx, h + 1.35, -0.38, 0.02); }
  for (const dx of [-w * 0.3, w * 0.25]) Bs(g, 1.2, 2.4, 0.8, std("#b8745a"), dx, h + 2.6, -d / 2, 0.05);
  return { m, x, z, w, h };
}
function lamp(p: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const iron = std("#2e3a32", 0.5);
  cyl(g, 0.16, 0.22, 0.6, iron, 0, 0.3, 0, 10); cyl(g, 0.07, 0.1, 4.2, iron, 0, 2.4, 0, 8); B(g, 0.9, 0.06, 0.06, iron, 0, 4.2, 0, 0.01);
  const on = lit("#ffe0a0", 2.4), off = std("#6a7080", 0.3);
  const lan = mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.6, 6), off, 0, 4.75, 0, g); lan.userData.noInk = true; cyl(g, 0.05, 0.34, 0.3, iron, 0, 5.2, 0, 6);
  const gl = glow(p, x, 4.75, z, 4.5, "#ffc870", 0); return { lan, on, off, gl };
}

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const r = rng(21);
  // ground: near street + quay (pavers), far bank, the Champ-de-Mars lawn, the river
  const pv = paveTex("#b3a990", 48, "pq"); const pm = stdMap(rep(pv, 60, 10), { roughness: 0.8 });
  const near = mesh(new THREE.PlaneGeometry(1200, 60), pm, 0, 0, NQ + 30, R); near.rotation.x = -Math.PI / 2; near.userData.noInk = true;
  const far = mesh(new THREE.PlaneGeometry(1600, 900), stdMap(rep(paveTex("#a89f88", 48, "pf"), 80, 45), { roughness: 0.85 }), 0, 0, FQ - 450, R); far.rotation.x = -Math.PI / 2; far.userData.noInk = true;
  const lawn = mesh(new THREE.PlaneGeometry(130, 300), std("#3f7a3a", 0.95), 0, 0.05, TZ + 20, R); lawn.rotation.x = -Math.PI / 2; lawn.userData.noInk = true;
  const wt = waterTex(); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(40, 4);
  const water = mesh(new THREE.PlaneGeometry(1600, FQ - NQ < 0 ? NQ - FQ + 4 : 94), new THREE.MeshStandardMaterial({ map: wt, color: "#8094bc", roughness: 0.08, metalness: 0.85, envMapIntensity: 1.2 }), 0, WATER, (NQ + FQ) / 2, R);
  water.rotation.x = -Math.PI / 2; water.userData.noInk = true;
  const qm = stdMap(rep(stoneTex(), 60, 1), { roughness: 0.9 });
  const qw = mesh(new THREE.PlaneGeometry(1200, 4), qm, 0, -1.5, NQ, R); qw.rotation.y = Math.PI; qw.userData.noInk = true;
  const qf = mesh(new THREE.PlaneGeometry(1600, 4), qm, 0, -1.5, FQ, R); qf.userData.noInk = true;
  // parapet on the near quay
  const pb = new Batch(), ps = std("#d6c6a4", 0.9); for (let x = -120; x < 120; x += 2.4) pb.add(new THREE.BoxGeometry(2.3, 0.9, 0.5), ps, x, 0.45, NQ + 0.3); pb.flush(R);
  // near row (behind the camera in most shots, faces the river: -z)
  const near_: Bld[] = []; { let x = -160; let i = 0; while (x < 160) { const w = 16 + r() * 6, h = 20 + r() * 4; near_.push(haus(R, x + w / 2, -6, w, h, 14, i, Math.PI, i % 2 === 0)); x += w + 0.2; i++; } }
  // far row (across the river), with the Champ-de-Mars gap round the tower axis
  const far_: Bld[] = []; { let x = -360; let i = 0; while (x < 360) { const w = 18 + r() * 8, h = 22 + r() * 5; if (Math.abs(x + w / 2) < 50) { x = 45; continue; } far_.push(haus(R, x + w / 2, FQ - 22, w, h, 16, 30 + i, 0, i % 3 === 1)); x += w + 0.3; i++; } }
  // reflections of the lit windows (vertical streaks on the water)
  for (const b of far_) { const s = glow(R, b.x, WATER + 0.2, FQ + 6, 1, "#ffb860", 0); s.scale.set(b.w * 0.7, 26, 1); s.center.set(0.5, 1); b.refl = s; }
  // lamps along the near quay + plane trees
  const lamps = [] as ReturnType<typeof lamp>[]; for (let x = -110; x <= 110; x += 13) lamps.push(lamp(R, x, NQ + 2.2));
  for (let x = -104; x <= 104; x += 26) if (Math.abs(x) > 20) tree(R, "broad", x, NQ + 7, 2.2, 40 + x);
  for (let x = -300; x <= 300; x += 22) if (Math.abs(x) > 40) tree(R, "broad", x, FQ - 8, 2.4, 70 + x);
  for (const sx of [-1, 1]) for (let z = TZ + 120; z > TZ - 120; z -= 24) tree(R, "broad", sx * 58, z, 2.6, 90 + z);
  // the tower: four lattice faces, platforms, the spire
  const tower = new THREE.Group(); tower.position.set(0, 0, TZ); R.add(tower);
  const lt = latticeTex(); const lm = new THREE.MeshStandardMaterial({ color: "#7a5640", map: lt, alphaMap: lt, transparent: false, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.7 });
  const NY = 60; for (let f = 0; f < 4; f++) { const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= NY; j++) { const v = j / NY, y = v * TH * 0.92, w = tw(y); pos.push(-w, y, w, w, y, w); uv.push(0, v, 1, v); if (j) { const k = j * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = mesh(g, lm, 0, 0, 0, tower); o.rotation.y = (f * Math.PI) / 2; o.userData.noInk = true; }
  const plat = (y: number, k: number) => { const w = tw(y) + k; const p = B(tower, w * 2, 2.2 * SC * 3, w * 2, std("#6e4c38", 0.7), 0, y, 0, 0.1); p.userData.ink = 0.002; };
  plat(57 * SC, 3 * SC); plat(115 * SC, 2 * SC); plat(276 * SC, 1.2 * SC);
  cyl(tower, 0.5, 1.2, TH * 0.1, std("#6e4c38"), 0, TH * 0.95, 0, 8); cyl(tower, 0.15, 0.3, TH * 0.06, std("#555"), 0, TH * 1.03, 0, 6);
  // the bulbs: dots along the four corner edges, the platform rims and the arch rims
  const bulbPos: number[] = [], bulbY: number[] = [];
  const addB = (x: number, y: number, z: number) => { bulbPos.push(x, y, z); bulbY.push(y); };
  for (let f = 0; f < 4; f++) { const a = (f * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), rot = (x: number, z: number): [number, number] => [x * c + z * s, -x * s + z * c];
    for (let j = 0; j < 520; j++) { const y = (j / 520) * TH * 0.95, w = tw(y); for (const sx of [-1, 1]) { const [X, Z] = rot(sx * w, w); addB(X, y, Z); } }
    for (const py of [57 * SC, 115 * SC]) { const w = tw(py) + 2; for (let k = 0; k < 60; k++) { const [X, Z] = rot(-w + (k / 59) * 2 * w, w); addB(X, py + 1.6, Z); } }
    for (let k = 0; k <= 50; k++) { const vv = (k / 50) * 0.155, aa = 0.2 * Math.sqrt(Math.max(0, 1 - Math.pow(vv / 0.155, 2))), y = vv * TH * 0.92, w = tw(y); for (const sx of [-1, 1]) { const [X, Z] = rot(sx * aa * 2 * w, w + 0.2); addB(X, y, Z); } } }
  const dot = glowDot(); const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(bulbPos, 3)); const bcol = new Float32Array(bulbPos.length); bg.setAttribute("color", new THREE.BufferAttribute(bcol, 3));
  const bulbs = new THREE.Points(bg, new THREE.PointsMaterial({ size: 5.5, sizeAttenuation: false, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  bulbs.userData.noInk = true; bulbs.renderOrder = 3; tower.add(bulbs);
  const towerGlow = glow(tower, 0, TH * 0.35, 0, TH * 1.1, "#ffb860", 0); const towerRefl = glow(R, 0, WATER + 0.3, FQ + 8, 1, "#ffb860", 0); towerRefl.scale.set(30, 60, 1); towerRefl.center.set(0.5, 1);
  // the letters A U T O S, vertical, in bulbs on the face toward the river (+z)
  const LET = ["A", "U", "T", "O", "S"], letters: THREE.Points[] = [];
  LET.forEach((L, i) => { const cv = document.createElement("canvas"); cv.width = 48; cv.height = 64; const g = cv.getContext("2d")!; g.fillStyle = "#fff"; g.font = `900 64px ${LAT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(L, 24, 34);
    const d = g.getImageData(0, 0, 48, 64).data, pts: number[] = [], yc = TH * (0.6 - i * 0.088), hgt = TH * 0.075, wid = TH * 0.052;
    for (let y = 0; y < 64; y += 3) for (let x = 0; x < 48; x += 3) if (d[(y * 48 + x) * 4 + 3] > 128) { const yy = yc + (0.5 - y / 64) * hgt; pts.push((x / 48 - 0.5) * wid, yy, tw(yy) + 1.2); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const lp = new THREE.Points(lg, new THREE.PointsMaterial({ size: 7, sizeAttenuation: false, map: dot, color: new THREE.Color("#fff2c0").multiplyScalar(1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    lp.visible = false; lp.userData.noInk = true; lp.renderOrder = 4; tower.add(lp); letters.push(lp); });
  // hidden subscribe sticker on a lamp post + the channel name on a kiosk poster
  sticker(R, 0.45, -6, 1.7, NQ + 2.45, 0);
  { const k = new THREE.Group(); k.position.set(14, 0, NQ + 6); R.add(k); cyl(k, 0.9, 0.9, 3.2, std("#2e4a3a", 0.6), 0, 1.6, 0, 16); const cp = cyl(k, 1.2, 0.2, 0.9, std("#2e4a3a", 0.6), 0, 3.6, 0, 16); cp.userData.ink = 0.002;
    panel(k, 1.3, 1.6, new THREE.MeshStandardMaterial({ map: channelTex("#a8322e", "#f3ead8", "PARIS"), roughness: 0.8 }), 0, 1.8, 0.92); }

  return { root: R, update: ({ t }: { t: number }) => {
    // windows: on in 1918 until the blackout; off by day; on again in the cascade after the war
    const day = t >= 55.3 && t < 58.14;
    const winOn = (i: number, n: number) => (t < 7.0 ? 1 : t < 8.9 ? (t < 7.25 + (i / n) * 1.0 ? 1 : 0) : t < 58.14 ? 0 : t > 58.3 + (i / n) * 1.3 ? 1 : 0);
    near_.forEach((b, i) => (b.m.emissiveIntensity = day ? 0 : winOn(i, near_.length)));
    far_.forEach((b, i) => { const k = day ? 0 : winOn(far_.length - 1 - i, far_.length); b.m.emissiveIntensity = k; b.refl!.material.opacity = 0.42 * k; });
    lamps.forEach((l, i) => { const on = !day && (t < 8.24 || (t >= 58.14 && t > 58.4 + i * 0.05)); l.lan.material = on ? l.on : l.off; l.gl.material.opacity = on ? 0.8 : 0; });
    // the tower: off until 60.9, then the bulbs race up the edges
    const lvl = t < 60.9 ? -1 : (t - 60.9) * TH * 0.62; let k = 0;
    for (let i = 0; i < bulbY.length; i++) { const on = bulbY[i] < lvl ? 1 : 0, tw2 = 0.85 + 0.15 * Math.sin(i * 12.9898 + t * 6); bcol[i * 3] = 1.25 * on * tw2; bcol[i * 3 + 1] = 0.95 * on * tw2; bcol[i * 3 + 2] = 0.55 * on * tw2; k += on; }
    (bg.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    towerGlow.material.opacity = 0.28 * k / bulbY.length; towerRefl.material.opacity = 0.5 * k / bulbY.length;
    letters.forEach((lp, i) => { lp.visible = t >= 64.6 + i * 0.16; });
  } };
}
const glowDot = () => ctex("fp_pdot", 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.8)"); gr.addColorStop(0.65, "rgba(255,255,255,0.15)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });

const C = (id: string, pose: Parameters<typeof pp>[1], face: Parameters<typeof pp>[2], t: number, seed: number, x: number, z: number, o: Partial<Act> = {}): Act => ({ ...pp(id, pose, face, t, seed), x, z, ...o });
const bob = (t: number, rate = 4) => 0.045 * Math.abs(Math.sin(t * rate * Math.PI));
const NIGHT = { tod: "night" as const, fog: [140, 1400] as [number, number], shadowR: 20 };
const crowd = (t: number, f0: string, f1: string, tf: number, dz = 0): Act[] => [
  C("civ1", [[0, "rest"], [tf, "point"]], [[0, f0], [tf, f1]], t, 6, -0.9, -33 + dz), C("civ2", [[0, "rest"], [tf + 0.15, "jump"]], [[0, f0], [tf + 0.15, f1]], t, 7, 0.8, -33.6 + dz, { flip: true, hop: t > tf + 0.15 ? 0.18 * Math.abs(Math.sin((t - tf) * 6)) : 0 }),
  C("poilu1", [[0, "rest"], [tf + 0.3, "fist"]], [[0, f0], [tf + 0.3, "big_laugh"]], t, 1, 2.5, -32.6 + dz, { flip: true }), C("poilu2", "rest", [[0, f0], [tf + 0.1, f1]], t, 2, -2.6, -32.2 + dz)];

const SHOTS: SetModule["shots"] = [
  // "so Paris turns off its lights," — down the quay street at night: windows die one by one, then the lamps
  { key: "pdark", a: 7.0, ...NIGHT, skyRot: 2.2, dof: 0.6, shadowR: 16,
    cam: ck([{ t: 7.0, p: [7, 1.4, -27.5], l: [-30, 5, -27], fov: 50, roll: 0.02, e: "b" }, { t: 8.9, p: [5, 1.65, -28.2], l: [-30, 5.5, -27], fov: 50 }]),
    cast: (t) => [C("civ1", "rest", [[7.0, "content"], [7.7, "oh"], [8.3, "nervous"]], t, 6, -2.5, -26.5), C("civ2", "rest", [[7.0, "smirk"], [8.0, "stunned"]], t, 7, -5.0, -30.4, { flip: true })] },
  // "So the engineer takes his bulbs" — golden hour, he strolls the quay with his crate, the tower behind
  { key: "pwalk", a: 55.34, tod: "golden", skyRot: 0.8, fog: [160, 1500], dof: 0.6, shadowR: 16,
    cam: ck([{ t: 55.34, p: [1.6, 1.35, -24.0], l: [-1.2, 6, -100], fov: 46, e: "b" }, { t: 58.14, p: [1.2, 1.5, -25.2], l: [-1.0, 7, -100], fov: 46 }]),
    focus: (t) => [-0.5, 1.6, lerp(-37.5, -32.5, cl((t - 55.34) / 2.8))],
    cast: (t) => [C("engineer", "crate", [[55.34, "content"], [56.4, "grin"]], t, 3, -0.5, lerp(-37.5, -32.5, cl((t - 55.34) / 2.8)), { hop: bob(t) })] },
  // "and lights up the real Paris instead." — night: the far bank lights up block by block, mirrored in the Seine
  { key: "plight", a: 58.14, ...NIGHT, skyRot: 1.6, shadowR: 16,
    cam: ck([{ t: 58.14, p: [5, 1.4, -22.5], l: [30, 8, -150], fov: 50, e: "b" }, { t: 60.86, p: [3.5, 2.6, -24.5], l: [30, 10, -150], fov: 50 }]),
    cast: (t) => [C("civ1", "rest", [[58.14, "oh"], [58.9, "wow"]], t, 6, 5.6, -32.4), C("civ2", "rest", [[58.14, "content"], [59.3, "grin"]], t, 7, 8.6, -33.6, { flip: true }),
      C("engineer", "bulb", [[58.14, "grin"]], t, 3, 11.4, -32.2, { flip: true })] },
  // "250,000 of them" — under the tower: the bulbs race up its edges
  { key: "tclimb", a: 60.86, ...NIGHT, skyRot: 0.4, fog: [300, 2400], shadowR: 40,
    cam: ck([{ t: 60.86, p: [46, 3, TZ + 70], l: [0, 30, TZ], fov: 56, roll: 0.05, e: "l" }, { t: 63.22, p: [30, 6, TZ + 84], l: [0, 95, TZ], fov: 56, roll: 0.02 }]) },
  // "on the Eiffel Tower" — wide from the quay, the whole tower lit, the crowd going wild
  { key: "twide", a: 63.22, ...NIGHT, skyRot: 0.9, fog: [300, 2400], shadowR: 16, dof: 0.5,
    cam: ck([{ t: 63.22, p: [0, 1.25, -19.5], l: [0, 34, TZ], fov: 46, e: "b" }, { t: 64.58, p: [0, 1.5, -21.0], l: [0, 38, TZ], fov: 46 }]),
    focus: [0, 40, TZ], cast: (t) => crowd(t, "wow", "wow", 63.9) },
  // "as a giant car ad." — the vertical letters light one by one; rise over the crowd toward the tower and hold
  { key: "tad", a: 64.58, ...NIGHT, skyRot: 0.9, fog: [300, 2400], shadowR: 16,
    cam: ck([{ t: 64.58, p: [0, 1.6, -21.5], l: [0, 46, TZ], fov: 44, e: "s" }, { t: 66.6, p: [0, 9, -46], l: [0, 56, TZ], fov: 40 }]),
    cast: (t) => crowd(t, "wow", "big_laugh", 64.9) },
];
export const SETS: SetModule[] = [{ name: "paris", build, shots: SHOTS }];
