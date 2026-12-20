// The bank's time/temperature sign (shot 1 hero; also 4, 10, 11, 18, 25, 28): a double-sided steel cabinet with a
// lit header (NORTHWIND FROST BANK), a split-flap time row (4 cells + colon) and a split-flap temperature row
// (3 cells + a printed degF plate). Every cell is a real split-flap: the upper flap hinges down on its axle, showing
// the new top half behind it and landing over the old bottom half with a small bounce. Snow sits on the hood and
// icicles hang from the cabinet's lower edge (they can be shed for the BONG, shot 4).
//
//   const s = bankSign({ mount: "pole" })     // origin at the foot of the pole (or at the wall bracket for "wall")
//   s.show({ time: "12:00", temp: -4 })        // instant
//   s.flip(from, to, sec)                      // sec = seconds since the change began; cells flip left to right
//   s.clacks(from, to)                         // the times (s after the change began) each flap lands, for SFX
//   s.timeline([[t, { time?, temp? }], ...]); s.update(t)   // stateless timeline on absolute time
//   s.shed(sec)                                // icicles fall (sec since the hit; < 0 = still hanging)
//   s.setGlow(k)                               // 0 day .. 1 night (header + hood lamps + flap face lift)
// Cabinet 1.72 x 1.62 x 0.36 m; characters are 0.34 m tall (legible at street distance, about 25 m for a phone frame).
import * as THREE from "three";
import { cnv, ctx2, canTex, slab, steel, paintM, finish, FONT, rnd, mesh, clamp01, rrPath } from "./wprops_util";

const CH = " 0123456789-";
const AW = 256, AH = 384;
let ATLAS: THREE.Texture | null = null;
function atlas() {
  if (ATLAS) return ATLAS; const c = cnv(AW * CH.length, AH), g = ctx2(c);
  for (let i = 0; i < CH.length; i++) {
    const x = i * AW; const gr = g.createLinearGradient(0, 0, 0, AH); gr.addColorStop(0, "#2b2e33"); gr.addColorStop(0.5, "#1c1e22"); gr.addColorStop(0.5, "#24272b"); gr.addColorStop(1, "#16181b");
    g.fillStyle = gr; rrPath(g, x + 6, 4, AW - 12, AH - 8, 16); g.fill();
    g.fillStyle = "#f4f1e6"; g.font = `800 ${AH * 0.82}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(CH[i], x + AW / 2, AH / 2 + AH * 0.035);
    // the split between the two flap halves
    g.fillStyle = "#050506"; g.fillRect(x, AH / 2 - 3, AW, 6);
    // faint wear on the printed character
    const r = rnd(i + 3); g.fillStyle = "rgba(30,30,30,0.18)"; for (let k = 0; k < 60; k++) g.fillRect(x + r() * AW, r() * AH, 1 + r() * 3, 1);
  }
  ATLAS = canTex(c); ATLAS.anisotropy = 16; return ATLAS;
}
const ci = (ch: string) => Math.max(0, CH.indexOf(ch));
/** a plane w x h whose UVs cover char ch's [v0, v1] band of the atlas (geometry-local v 0..1 maps to v0..v1) */
function setUV(g: THREE.BufferGeometry, ch: string, v0: number, v1: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute, base = g.userData.base as Float32Array, k = ci(ch), u0 = (k * AW + 2) / (AW * CH.length), u1 = ((k + 1) * AW - 2) / (AW * CH.length);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * base[i * 2], v0 + (v1 - v0) * base[i * 2 + 1]);
  uv.needsUpdate = true;
}
const plane = (w: number, h: number) => { const g = new THREE.PlaneGeometry(w, h); g.userData.base = Float32Array.from(g.attributes.uv.array as Float32Array); return g; };

type Cell = { set: (from: string, to: string, k: number) => void; g: THREE.Group };
function flapCell(mat: THREE.Material, w: number, h: number, house: THREE.Material): Cell {
  const g = new THREE.Group(), e = 0.0015;
  // housing: dark recess with side rails and the axle
  mesh(new THREE.BoxGeometry(w + 0.024, h + 0.03, 0.05), house, g, 0, 0, -0.03);
  const axle = mesh(new THREE.CylinderGeometry(0.004, 0.004, w + 0.016, 10), steel("#55585c", 0.5), g, 0, 0, 0.002); axle.rotation.z = Math.PI / 2;
  const topS = plane(w, h / 2), botS = plane(w, h / 2), fF = plane(w, h / 2), fB = plane(w, h / 2);
  fB.rotateX(Math.PI); fB.translate(0, h / 4, -e * 0.5); fF.translate(0, h / 4, e * 0.5); topS.translate(0, h / 4, -e * 2); botS.translate(0, -h / 4, -e * 0.2);
  const mTop = mesh(topS, mat, g), mBot = mesh(botS, mat, g); mTop.castShadow = mBot.castShadow = false;
  const pivot = new THREE.Group(); pivot.position.z = 0.003; g.add(pivot);
  const mF = mesh(fF, mat, pivot), mB = mesh(fB, mat, pivot); mF.castShadow = mB.castShadow = false;
  const set = (from: string, to: string, k: number) => {
    if (from === to || k <= 0) { setUV(topS, from, 0.5, 1); setUV(botS, from, 0, 0.5); setUV(fF, from, 0.5, 1); setUV(fB, from, 0, 0.5); pivot.rotation.x = 0; pivot.visible = false; return; }
    if (k >= 1) { setUV(topS, to, 0.5, 1); setUV(botS, to, 0, 0.5); pivot.visible = false; return; }
    // the flap falls under gravity (accelerating), lands, and bounces once
    const fall = 0.8, a = k < fall ? Math.PI * Math.pow(k / fall, 1.8) : Math.PI - 0.22 * Math.sin(Math.PI * (k - fall) / (1 - fall));
    setUV(topS, to, 0.5, 1); setUV(botS, from, 0, 0.5); setUV(fF, from, 0.5, 1); setUV(fB, to, 0, 0.5);
    pivot.visible = true; pivot.rotation.x = -a;
  };
  set(" ", " ", 0);
  return { set, g };
}

export type SignVal = { time: string; temp: number };
const timeCells = (s: string) => { const [h, m] = s.split(":"); return (h.padStart(2, " ") + m.padStart(2, "0")).split(""); };
const tempCells = (v: number) => { const s = String(Math.round(v)); return s.padStart(3, " ").slice(-3).split(""); };
const FLIP = 0.2, STAG = 0.13;
function header() {
  const c = cnv(1600, 240), g = ctx2(c); const gr = g.createLinearGradient(0, 0, 0, 240); gr.addColorStop(0, "#0f3a5e"); gr.addColorStop(1, "#0a2a46"); g.fillStyle = gr; g.fillRect(0, 0, 1600, 240);
  g.strokeStyle = "rgba(220,240,255,0.5)"; g.lineWidth = 6; g.strokeRect(14, 14, 1572, 212);
  g.fillStyle = "#f2f8ff"; g.font = `800 112px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; (g as unknown as { letterSpacing: string }).letterSpacing = "10px";
  g.fillText("NORTHWIND", 800, 98); g.font = `700 54px ${FONT}`; (g as unknown as { letterSpacing: string }).letterSpacing = "22px"; g.fillStyle = "#9fe2ee"; g.fillText("FROST BANK", 800, 186);
  return canTex(c);
}
function degPlate() {
  const c = cnv(320, 384), g = ctx2(c); g.fillStyle = "#1c1e22"; rrPath(g, 6, 4, 308, 376, 18); g.fill();
  g.fillStyle = "#f4f1e6"; g.font = `800 300px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("F", 200, 205);
  g.lineWidth = 26; g.strokeStyle = "#f4f1e6"; g.beginPath(); g.arc(64, 84, 34, 0, Math.PI * 2); g.stroke(); return canTex(c);
}

/** a soft rounded snow pillow (w x h x d), flat underneath; seed varies the lumps */
export function snowPillow(w: number, h: number, d: number, seed = 1, mat?: THREE.Material) {
  const geo = new THREE.BoxGeometry(1, 1, 1, 32, 6, 10), p = geo.attributes.position, r = rnd(seed), ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) * 2, y = p.getY(i) + 0.5, z = p.getZ(i) * 2;   // x, z in -1..1, y in 0..1
    // rounded (superelliptic) cross-section, gentle lumps on top, and a rim that droops over the edge like a cornice
    const ex = Math.abs(x), ez = Math.abs(z), edge = Math.pow(Math.pow(ex, 6) + Math.pow(ez, 6), 1 / 6), e = Math.min(1, edge);
    const lump = 0.88 + 0.12 * Math.sin(x * 5 + ph[0]) * Math.sin(z * 3 + ph[1]) + 0.05 * Math.sin(x * 13 + ph[2]);
    const top = Math.pow(Math.max(0, 1 - Math.pow(e, 3)), 0.45) * lump;
    y = y * Math.max(0.04, top) - 0.22 * Math.pow(e, 8) * (1 - y);
    x *= 1 + 0.04 * Math.sin(z * 4 + ph[1]); z *= 1 + 0.06 * Math.sin(x * 3 + ph[2]);
    p.setXYZ(i, (x * w) / 2, y * h, (z * d) / 2);
  }
  geo.computeVertexNormals();
  const m = mat ?? (() => { const s = new THREE.MeshStandardMaterial({ color: "#f6f9fc", roughness: 0.85, envMapIntensity: 0.6 }); s.userData.noInk = true; return s; })();
  const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; o.userData.noInk = true; return o;
}
/** a lumpy tapered icicle (length L), tip at -L */
export function icicle(L: number, seed: number, mat: THREE.Material) {
  const r = rnd(seed), pts: THREE.Vector2[] = [], N = 14;
  for (let i = 0; i <= N; i++) { const t = i / N; const rad = 0.012 * (1 - t) ** 1.4 * (0.75 + 0.5 * r()) + 0.0006 + (i === 0 ? 0.004 : 0); pts.push(new THREE.Vector2(rad, -t * L)); }
  const g = new THREE.LatheGeometry(pts.reverse(), 10); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.userData.noInk = true; return m;
}

export function bankSign(o: { mount?: "pole" | "wall"; poleH?: number; scale?: number } = {}) {
  const root = new THREE.Group(); root.name = "bankSign";
  const W = 1.72, H = 1.62, D = 0.36, cw = 0.3, chh = 0.44, gap = 0.028, poleH = o.poleH ?? 4.0, SCL = o.scale ?? 1.35;
  const head = new THREE.Group(); root.add(head); head.scale.setScalar(SCL);
  const cabY = o.mount === "wall" ? -(H / 2) * SCL - 0.3 : poleH + (H / 2) * SCL;
  head.position.y = cabY;
  const body = paintM("#20384e", 0.45), house = paintM("#0c0d0f", 0.7);
  mesh(slab(W, H, D, 0.05, 0.02, 8), body, head);
  const mat = new THREE.MeshStandardMaterial({ map: atlas(), roughness: 0.42, metalness: 0.0, emissiveMap: atlas(), emissive: new THREE.Color("#000000"), envMapIntensity: 0.8 });
  mat.userData.noInk = true;
  const hdrM = new THREE.MeshStandardMaterial({ map: header(), emissiveMap: header(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.15, roughness: 0.3 }); hdrM.userData.noInk = true;
  const degM = new THREE.MeshStandardMaterial({ map: degPlate(), roughness: 0.42, emissiveMap: degPlate(), emissive: new THREE.Color("#000000") }); degM.userData.noInk = true;
  const lampM = new THREE.MeshStandardMaterial({ color: "#fff4dc", emissive: new THREE.Color("#ffe9c0"), emissiveIntensity: 0.2, roughness: 0.3 }); lampM.userData.noInk = true;
  const faces: { time: Cell[]; temp: Cell[] }[] = [];
  for (const side of [1, -1]) {
    const F = new THREE.Group(); F.rotation.y = side > 0 ? 0 : Math.PI; F.position.z = 0; head.add(F); const z = D / 2;
    // header light box with a frosted acrylic face
    const hb = mesh(new THREE.PlaneGeometry(W - 0.14, 0.3), hdrM, F, 0, H / 2 - 0.22, z + 0.004); hb.castShadow = false;
    // rows: time (4 cells + colon) and temperature (3 cells + degF plate)
    const time: Cell[] = [], temp: Cell[] = [];
    const ty = 0.12, py = -0.42;
    const xsT = [-0.66, -0.66 + cw + gap, 0.66 - 2 * cw - gap, 0.66 - cw].map((x) => x + cw / 2);
    xsT.forEach((x) => { const c = flapCell(mat, cw, chh, house); c.g.position.set(x, ty, z + 0.004); F.add(c.g); time.push(c); });
    for (const dy of [0.08, -0.08]) mesh(new THREE.BoxGeometry(0.045, 0.045, 0.012), new THREE.MeshStandardMaterial({ color: "#f4f1e6", roughness: 0.4, emissive: new THREE.Color("#000") }), F, 0, ty + dy, z + 0.006);
    const xsP = [-0.66, -0.66 + cw + gap, -0.66 + 2 * (cw + gap)].map((x) => x + cw / 2);
    xsP.forEach((x) => { const c = flapCell(mat, cw, chh, house); c.g.position.set(x, py, z + 0.004); F.add(c.g); temp.push(c); });
    mesh(new THREE.BoxGeometry(0.32, chh + 0.03, 0.05), house, F, 0.66 - 0.17, py, z - 0.026);
    mesh(new THREE.PlaneGeometry(0.29, chh), degM, F, 0.66 - 0.17, py, z + 0.001);
    // hood over the face with a lamp strip underneath (front-lit flaps at night)
    mesh(new THREE.BoxGeometry(W - 0.02, 0.025, 0.12), body, F, 0, H / 2 - 0.02, z + 0.06);
    mesh(new THREE.BoxGeometry(W - 0.02, 0.022, 0.1), body, F, 0, -0.17, z + 0.05);
    const ls = mesh(new THREE.BoxGeometry(W - 0.2, 0.012, 0.02), lampM, F, 0, -0.185, z + 0.085); ls.castShadow = false;
    const ls2 = mesh(new THREE.BoxGeometry(W - 0.2, 0.012, 0.02), lampM, F, 0, H / 2 - 0.035, z + 0.105); ls2.castShadow = false;
    // corner screws
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const s = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 12), steel("#b8bcc0", 0.3), F, sx * (W / 2 - 0.04), sy * (H / 2 - 0.04), z + 0.002); s.rotation.x = Math.PI / 2; }
    faces.push({ time, temp });
  }
  // cabinet lid flashing, snow cap on top, icicles under the lower edge
  mesh(new THREE.BoxGeometry(W + 0.04, 0.03, D + 0.06), body, head, 0, H / 2 + 0.015, 0);
  const snow = snowPillow(W + 0.12, 0.2, D + 0.2, 4); snow.position.y = H / 2 + 0.028; head.add(snow);
  // service door on one end (seams, two hinges, a keyed latch) and a louvred vent on the other
  const seam = paintM("#0d1720", 0.6);
  for (const sx of [1, -1]) { const x = sx * (W / 2 + 0.001);
    if (sx > 0) { for (const [dy, dz, w, h, d] of [[0.6, 0, 0.004, 0.006, D - 0.06], [-0.6, 0, 0.004, 0.006, D - 0.06], [0, D / 2 - 0.03, 0.004, 1.2, 0.006], [0, -D / 2 + 0.03, 0.004, 1.2, 0.006]] as number[][]) mesh(new THREE.BoxGeometry(w, h, d), seam, head, x, dy, dz);
      for (const hy of [0.4, -0.4]) { const hg = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 12), steel("#7b8085", 0.4), head, x + 0.008, hy, D / 2 - 0.03); hg.name = "hinge"; }
      const lk = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 16), steel("#c0c4c8", 0.3), head, x + 0.01, 0, -D / 2 + 0.07); lk.rotation.z = Math.PI / 2; }
    else for (let i = 0; i < 7; i++) { const v = mesh(new THREE.BoxGeometry(0.02, 0.012, D - 0.12), paintM("#182c3d", 0.5), head, x - 0.006, -0.2 + i * 0.05, 0); v.rotation.x = 0; v.rotation.z = -0.5; }
  }
  const iceM = new THREE.MeshPhysicalMaterial({ color: "#e9f4fb", roughness: 0.08, transmission: 0, transparent: true, opacity: 0.82, clearcoat: 1, envMapIntensity: 1.6 }); iceM.userData.noInk = true;
  const ice: { m: THREE.Mesh; p: THREE.Vector3; d: number; rv: THREE.Vector3 }[] = [], ri = rnd(17);
  for (const side of [1, -1]) for (let i = 0; i < 14; i++) {
    const L = 0.05 + ri() ** 2 * 0.26, x = -W / 2 + 0.06 + (i + ri() * 0.6) * ((W - 0.12) / 14), m = icicle(L, i * 7 + (side > 0 ? 1 : 2), iceM);
    m.position.set(x, -H / 2, side * (D / 2 - 0.01)); head.add(m); ice.push({ m, p: m.position.clone(), d: ri() * 0.12, rv: new THREE.Vector3(ri() - 0.5, ri() - 0.5, ri() - 0.5).multiplyScalar(9) });
  }
  // mount
  if (o.mount === "wall") {
    const arm = steel("#3b3f44", 0.5), L = W * SCL + 0.5; mesh(new THREE.BoxGeometry(0.08, 0.08, L), arm, root, 0, 0, L / 2);
    const brace = mesh(new THREE.CylinderGeometry(0.014, 0.014, Math.hypot(L * 0.6, 0.6), 10), arm, root, 0, -0.3, L * 0.3); brace.rotation.x = Math.atan2(L * 0.6, 0.6);
    for (const z of [-0.5, 0.5]) { const rod = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 10), arm, root, 0, -0.16, L / 2 + 0.15 + z * W * SCL * 0.8); rod.name = "hanger"; }
    head.position.z = L / 2 + 0.15; head.rotation.y = Math.PI / 2;
    mesh(new THREE.BoxGeometry(0.22, 0.3, 0.02), arm, root, 0, 0, 0.01);
  } else {
    const pm = steel("#2f3337", 0.45);
    mesh(new THREE.CylinderGeometry(0.1, 0.11, poleH + 0.2, 28), pm, root, 0, (poleH + 0.2) / 2, 0);
    mesh(new THREE.BoxGeometry(0.5, 0.025, 0.5), pm, root, 0, 0.0125, 0);
    for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) { mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.06, 6), steel("#8a8e92", 0.35), root, x, 0.04, z); }
    // saddle bracket on the pole top, bolted under the cabinet, and the power conduit running into it
    mesh(new THREE.BoxGeometry(W * SCL - 0.3, 0.1, 0.16), pm, root, 0, poleH + 0.02, 0);
    for (const x of [-0.5, 0.5]) mesh(new THREE.BoxGeometry(0.06, 0.24, 0.2), pm, root, x * SCL, poleH - 0.1, 0);
    mesh(new THREE.CylinderGeometry(0.016, 0.016, poleH - 0.4, 10), steel("#8b9095", 0.45), root, 0.13, (poleH - 0.4) / 2 + 0.35, 0.05);
    mesh(new THREE.BoxGeometry(0.1, 0.14, 0.05), steel("#55595e", 0.45), root, 0.13, 0.42, 0.08);   // pull box at the base
    const sp = snowPillow(0.46, 0.05, 0.46, 8); sp.position.set(0, 0.025, 0); root.add(sp);
  }
  finish(root); snow.castShadow = true;
  const state = { from: { time: "12:00", temp: 56 } as SignVal, to: { time: "12:00", temp: 56 } as SignVal, sec: 99 };
  const apply = (from: SignVal, to: SignVal, sec: number) => {
    const fT = timeCells(from.time), tT = timeCells(to.time), fP = tempCells(from.temp), tP = tempCells(to.temp);
    let n = 0; const order: { row: "time" | "temp"; i: number; d: number }[] = [];
    fT.forEach((c, i) => { if (c !== tT[i]) order.push({ row: "time", i, d: n++ * STAG }); });
    fP.forEach((c, i) => { if (c !== tP[i]) order.push({ row: "temp", i, d: n++ * STAG }); });
    for (const f of faces) {
      f.time.forEach((c, i) => { const od = order.find((q) => q.row === "time" && q.i === i); c.set(fT[i], tT[i], od ? clamp01((sec - od.d) / FLIP) : 1); });
      f.temp.forEach((c, i) => { const od = order.find((q) => q.row === "temp" && q.i === i); c.set(fP[i], tP[i], od ? clamp01((sec - od.d) / FLIP) : 1); });
    }
  };
  let TL: [number, Partial<SignVal>][] = [];
  const api = {
    group: root, faces,
    show: (v: SignVal) => apply(v, v, 1),
    flip: (from: SignVal, to: SignVal, sec: number) => apply(from, to, sec),
    clacks: (from: SignVal, to: SignVal) => { const out: number[] = []; let n = 0; const fT = timeCells(from.time), tT = timeCells(to.time), fP = tempCells(from.temp), tP = tempCells(to.temp);
      fT.forEach((c, i) => { if (c !== tT[i]) out.push(n++ * STAG + FLIP * 0.8); }); fP.forEach((c, i) => { if (c !== tP[i]) out.push(n++ * STAG + FLIP * 0.8); }); return out; },
    timeline: (tl: [number, Partial<SignVal>][]) => { TL = tl.slice().sort((a, b) => a[0] - b[0]); },
    update: (t: number) => {
      let cur: SignVal = { ...state.from }; let prev = cur, t0 = -1e9;
      TL.forEach(([tk, v], i) => { if (tk > t) return; prev = i === 0 ? { ...cur, ...v } : cur; cur = { ...cur, ...v }; t0 = tk; });
      apply(prev, cur, t - t0);
    },
    shed: (sec: number) => { for (const q of ice) { const a = sec - q.d; if (a <= 0) { q.m.position.copy(q.p); q.m.rotation.set(0, 0, 0); q.m.visible = true; continue; }
      const drop = (0.5 * 9.81 * a * a) / SCL, floorDrop = (cabY - (H / 2) * SCL) / SCL; if (drop > floorDrop) { q.m.visible = false; continue; }
      q.m.visible = true; q.m.position.set(q.p.x, q.p.y - drop, q.p.z); q.m.rotation.set(q.rv.x * a * a, q.rv.y * a, q.rv.z * a * a); } },
    setGlow: (k: number) => { hdrM.emissiveIntensity = 0.15 + 1.6 * k; lampM.emissiveIntensity = 0.2 + 3 * k; mat.emissive.setScalar(0.32 * k); degM.emissive.setScalar(0.32 * k); },
    get headPos() { return head.position; },
  };
  api.show({ time: "12:00", temp: 56 });
  return api;
}
export type BankSign = ReturnType<typeof bankSign>;
