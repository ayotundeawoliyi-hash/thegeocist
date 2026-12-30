// THE NINJA SHORT · soft furnishings built as cloth, not boxes: a futon set (a soft mattress with bulging sides and
// piped seams; a thick silk quilt that lies puffed and tufted on top, rolls over the mattress edges, falls to the mats in
// hanging folds and pools a little on the floor, its head end turned back to show the velvet collar; a samurai box
// pillow with a soft paper-wrapped cushion gathered at the ends) and a floor cushion (zabuton) with a puffed, tufted top.
import * as THREE from "three";
import { mesh, rng, tex } from "../barings/real";
import * as P from "./paint";

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** indigo silk brocade: twill weave, gold chrysanthemums with real petals, vine scrolls; with a raised-weave normal map */
function brocade() {
  const draw = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number, height: boolean) => {
    g.fillStyle = height ? "#808080" : "#1c2862"; g.fillRect(0, 0, w, h);
    g.lineWidth = 1; for (let k = -h; k < w; k += 4) { g.strokeStyle = height ? "rgba(255,255,255,0.18)" : "rgba(90,110,190,0.18)"; g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke(); }
    if (!height) for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "10,14,40" : "70,90,170"},0.25)`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1); }
    // vine scrolls
    g.lineWidth = 3; g.strokeStyle = height ? "rgba(255,255,255,0.55)" : "rgba(214,170,80,0.6)";
    for (let k = 0; k < 14; k++) { const x = r() * w, y = r() * h, s = 30 + r() * 30; g.beginPath(); for (let a = 0; a < 9; a += 0.2) { const rr = s * (1 - a / 10); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.stroke(); }
    // chrysanthemums: sixteen petals with a darker vein, a seeded centre
    const pts: [number, number][] = []; for (let y = 60; y < h; y += 170) for (let x = (y / 170) % 2 ? 140 : 40; x < w; x += 200) pts.push([x + (r() - 0.5) * 40, y + (r() - 0.5) * 40]);
    for (const [x, y] of pts) { const s = 34 + r() * 14;
      for (let p = 0; p < 16; p++) { const a = (p / 16) * Math.PI * 2; g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = height ? "#f0f0f0" : (p % 2 ? "#e8b84e" : "#f4cc66"); g.beginPath(); g.ellipse(s * 0.55, 0, s * 0.45, s * 0.11, 0, 0, 7); g.fill();
        if (!height) { g.strokeStyle = "rgba(120,70,20,0.55)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(s * 0.18, 0); g.lineTo(s * 0.9, 0); g.stroke(); } g.restore(); }
      g.fillStyle = height ? "#c0c0c0" : "#b8401e"; g.beginPath(); g.arc(x, y, s * 0.2, 0, 7); g.fill();
      if (!height) { g.fillStyle = "rgba(255,220,120,0.9)"; for (let k = 0; k < 10; k++) { const a = r() * 7, d = r() * s * 0.16; g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 2, 2); } } }
  };
  return tex("brocade|indigo", 1024, 1024, (g, w, h, r) => draw(g, w, h, r, false), (g, w, h, r) => draw(g, w, h, r, true), 2.2, 61);
}
/** plain cotton weave with a fine normal map (mattress cover, pillow wrap) */
function cotton(key: string, base: string, stripe?: string) {
  return tex("cotton|" + key, 512, 512, (g, w, h, r) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "120,110,90"},${0.06 + r() * 0.08})`; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1); }
    if (stripe) { g.fillStyle = stripe; for (let x = 0; x < w; x += 64) { g.fillRect(x, 0, 6, h); g.fillRect(x + 12, 0, 2, h); } } },
    (g, w, h) => { for (let y = 0; y < h; y += 2) { g.fillStyle = y % 4 ? "#909090" : "#707070"; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 2) { g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x, 0, 1, h); } }, 1.2, 62);
}
/** a soft rounded-corner outline (superellipse) as points, for piping and soft boxes */
function softOutline(hw: number, hd: number, y: number, n = 96, p = 7) {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    out.push(new THREE.Vector3(Math.sign(c) * Math.abs(c) ** (2 / p) * hw, y, Math.sign(s) * Math.abs(s) ** (2 / p) * hd)); }
  return out;
}
const piping = (p: THREE.Object3D, pts: THREE.Vector3[], rad: number, m: THREE.Material) => { const t = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), pts.length * 2, rad, 6, true), m); p.add(t); return t; };

/** a soft box: a subdivided box whose footprint is a superellipse, sides bulging, top domed */
function softBox(w: number, h: number, d: number, bulge: number, dome: number, seed: number) {
  const g = new THREE.BoxGeometry(w, h, d, 32, 8, 48), pp = g.attributes.position as THREE.BufferAttribute, r = rng(seed);
  const ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < pp.count; i++) { let nx = pp.getX(i) / (w / 2), nz = pp.getZ(i) / (d / 2); const ny = pp.getY(i) / (h / 2);
    const R = (Math.abs(nx) ** 7 + Math.abs(nz) ** 7) ** (1 / 7); if (R > 1) { nx /= R; nz /= R; }
    const b = 1 + bulge * (1 - ny * ny) * Math.max(Math.abs(nx), Math.abs(nz)) ** 4;
    let y = pp.getY(i); if (ny > 0.99) y += dome * (1 - nx * nx) * (1 - nz ** 4) + 0.004 * Math.sin(nx * 7 + ph[0]) * Math.sin(nz * 5 + ph[1]);
    pp.setXYZ(i, nx * (w / 2) * b, y + h / 2, nz * (d / 2) * b); }
  g.computeVertexNormals(); return g;
}

/** the futon set on the floor of group g (origin at the mattress centre, on the mats); head toward -z */
export function futonSet(g: THREE.Object3D, o: { lac: THREE.Material; gold: THREE.Material; seed?: number }) {
  const r = rng(o.seed ?? 5);
  const MW = 1.0, ML = 2.0, MH = 0.16;
  // the mattress: white cotton, soft bulging sides, piped top and bottom seams
  const C = cotton("mattress", "#f2ede0");
  const cm = new THREE.MeshStandardMaterial({ map: C.map, normalMap: C.normal, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.92 });
  C.map.repeat.set(3, 5); C.normal!.repeat.set(3, 5);
  g.add(mesh(softBox(MW, MH, ML, 0.05, 0.01, 3), cm));
  const pipeM = new THREE.MeshStandardMaterial({ color: "#e6dfcc", roughness: 0.9 });
  piping(g, softOutline(MW / 2 + 0.004, ML / 2 + 0.004, MH + 0.002), 0.009, pipeM); piping(g, softOutline(MW / 2, ML / 2, 0.006), 0.009, pipeM);

  // the quilt: one cloth grid, rows along its length so the turned-back collar can take its own material
  const QW = 1.13, QL = 1.9, NS = 96, NT = 140, a = MW / 2 - 0.03, H0 = MH + 0.055, rr = 0.06, ZOFF = 0.12, ZF = ML / 2 - 0.03, ZFOLD = -0.62, RF = 0.028;
  const pos = new Float32Array((NS + 1) * (NT + 1) * 3), uv = new Float32Array((NS + 1) * (NT + 1) * 2);
  const drape = (e: number, top: number) => {   // cloth running e metres past the edge: over the roll, down, then out along the floor
    const arc = (Math.PI / 2) * rr, drop = top - rr - 0.012;
    if (e <= 0) return [0, top, 0];
    if (e < arc) { const th = e / rr; return [rr * Math.sin(th), top - rr + rr * Math.cos(th), e / arc * 0.3]; }
    const e2 = e - arc; if (e2 < drop) return [rr + e2 * 0.22, top - rr - e2, 0.3 + 0.7 * e2 / drop];
    const e3 = e2 - drop; return [rr + drop * 0.22 + e3 * 0.9, 0.012 + 0.006 * Math.sin(e3 * 40), 1];
  };
  const tufts: THREE.Vector3[] = [];
  for (let j = 0; j <= NT; j++) for (let i = 0; i <= NS; i++) {
    const s = -QW / 2 + (i / NS) * QW, t = -QL / 2 + (j / NT) * QL, z0 = t + ZOFF, k = (j * (NS + 1) + i);
    // the top: puffed, rumpled, dimpled at the stitched ties every 0.3 m
    const sx = Math.abs(s) - a, ez = z0 - ZF;
    let top = H0 + 0.012 * Math.sin(s * 6.5 + t * 2.4) * Math.sin(t * 4.7 + 1.3) + 0.008 * Math.sin(s * 13 - t * 9) + 0.02 * Math.exp(-((s + 0.12) ** 2 * 8 + (z0 - 0.25) ** 2 * 3));
    const ts = Math.round(s / 0.3) * 0.3, tt = Math.round(z0 / 0.3) * 0.3, dd = (s - ts) ** 2 + (z0 - tt) ** 2;
    const inTop = Math.abs(ts) < a - 0.05 && tt < ZF - 0.05 && tt > ZFOLD + 0.2;
    if (inTop) top -= 0.016 * Math.exp(-dd / 0.0014);
    const [dx, yx, fx] = drape(sx, top), [dz, yz, fz] = drape(ez, top);
    let x = Math.sign(s) * (Math.min(Math.abs(s), a) + dx), z = Math.min(z0, ZF) + dz, y = Math.min(yx, yz);
    // hanging folds: in and out along the edge, deeper toward the floor
    x += Math.sign(s) * fx * 0.014 * (0.55 + 0.45 * Math.sin(z0 * 3.1 + s)) * Math.sin(z0 * 19 + 2.4 * Math.sin(z0 * 4.3) + 1.3 * Math.sin(z0 * 11.7)) * (sx > 0 ? 1 : 0);
    z += fz * 0.014 * (0.55 + 0.45 * Math.sin(s * 3.7)) * Math.sin(s * 18 + 2.1 * Math.sin(s * 5.1) + 1.2 * Math.sin(s * 12.3)) * (ez > 0 ? 1 : 0);
    if (sx > 0 && ez > 0) { const c = Math.min(sx, ez); x += Math.sign(s) * c * 0.15; z += c * 0.15; }   // the corner swings out a little
    // the head: turned back over itself, curling up and over onto the top
    let fold = 0;
    if (z0 < ZFOLD) { const d = ZFOLD - z0, Lc = Math.PI * RF; fold = 1;
      if (d < Lc) { const ph = d / RF; z = ZFOLD - RF * Math.sin(ph); y = top + RF - RF * Math.cos(ph); }
      else { z = ZFOLD + (d - Lc) * 0.98; y = top + 2 * RF + 0.006 * Math.sin(s * 9); } }
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = (s + QW / 2) * 1.6; uv[k * 2 + 1] = (t + QL / 2) * 1.6;
    if (inTop && dd < 1e-4 && !fold && i % 2 === 0) tufts.push(new THREE.Vector3(x, y, z));
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const idx: number[] = []; const foldRow = Math.floor(((ZFOLD - ZOFF) + QL / 2) / QL * NT) + 1;
  for (let j = 0; j < NT; j++) for (let i = 0; i < NS; i++) { const A = j * (NS + 1) + i, B = A + 1, Cc = A + NS + 1, D = Cc + 1; idx.push(A, Cc, B, B, Cc, D); }
  geo.setIndex(idx); geo.computeVertexNormals();
  geo.addGroup(0, foldRow * NS * 6, 1); geo.addGroup(foldRow * NS * 6, (NT - foldRow) * NS * 6, 0);
  const B = brocade();
  const silk = new THREE.MeshPhysicalMaterial({ map: B.map, normalMap: B.normal, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.5, sheen: 0.35, sheenColor: new THREE.Color("#5068c0"), sheenRoughness: 0.5, side: THREE.DoubleSide });
  const vel = cotton("velvet", "#1a1636");
  const velvet = new THREE.MeshPhysicalMaterial({ map: vel.map, normalMap: vel.normal, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#6a60b0"), side: THREE.DoubleSide });
  const quilt = mesh(geo, [silk, velvet]); g.add(quilt);
  // the quilt's piped edge all round (gives the cloth its thickness at the hem)
  const edge: THREE.Vector3[] = [], P3 = (i: number, j: number) => { const k = j * (NS + 1) + i; return new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); };
  for (let i = 0; i <= NS; i += 2) edge.push(P3(i, 0)); for (let j = 2; j <= NT; j += 2) edge.push(P3(NS, j)); for (let i = NS - 2; i >= 0; i -= 2) edge.push(P3(i, NT)); for (let j = NT - 2; j > 0; j -= 2) edge.push(P3(0, j));
  piping(g, edge, 0.008, new THREE.MeshStandardMaterial({ color: "#1c2458", roughness: 0.55 }));
  // red silk tie-knots at the stitches
  const knot = new THREE.MeshStandardMaterial({ color: "#c8202a", roughness: 0.6 });
  for (const p of tufts) for (const rot of [0.6, -0.6]) { const kn = mesh(new THREE.CapsuleGeometry(0.004, 0.022, 3, 6), knot, false); kn.position.copy(p).add(new THREE.Vector3(0, 0.003, 0)); kn.rotation.set(Math.PI / 2, 0, rot + r() * 0.3); g.add(kn); }

  // the box pillow at the head: a lacquer stand (narrow top, gold rim) with a soft cushion gathered at both ends, a paper band
  { const pg = new THREE.Group(); pg.position.set(0, MH + 0.005, -ML / 2 + 0.16); g.add(pg);
    const sh = new THREE.Shape([new THREE.Vector2(-0.07, 0), new THREE.Vector2(0.07, 0), new THREE.Vector2(0.05, 0.09), new THREE.Vector2(-0.05, 0.09)]);
    const st = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), o.lac); st.rotation.y = Math.PI / 2; st.position.x = -0.15; pg.add(st);
    for (const s of [-1, 1]) { const rim = mesh(new THREE.BoxGeometry(0.004, 0.096, 0.15), o.gold); rim.position.set(s * 0.157, 0.045, 0); pg.add(rim); }
    const L = 0.36, R0 = 0.07, cg = new THREE.CylinderGeometry(R0, R0, L, 48, 36, false), cp = cg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), u = Math.abs(y) / (L / 2), an = Math.atan2(z, x);
      let k = 1 - 0.7 * sm(0.7, 1.0, u) ** 1.4; k *= 1 + 0.12 * Math.sin(an * 14) * sm(0.72, 1, u) + 0.015 * Math.sin(an * 5 + y * 30);
      let nx = x * k, nz = z * k; if (nx < -R0 * 0.75) nx = -R0 * 0.75 + (nx + R0 * 0.75) * 0.3;   // flattened where it rests on the stand
      cp.setXYZ(i, nx, y, nz); }
    cg.computeVertexNormals();
    const PC = cotton("pillow", "#c8b090", "rgba(150,40,40,0.4)"); PC.map.repeat.set(2, 1);
    const cush = mesh(cg, new THREE.MeshStandardMaterial({ map: PC.map, normalMap: PC.normal, roughness: 0.8 })); cush.rotation.z = Math.PI / 2; cush.rotation.y = 0; cush.position.y = 0.09 + R0 * 0.78; cush.rotation.x = 0; pg.add(cush);
    const band = mesh(new THREE.CylinderGeometry(R0 * 1.02, R0 * 1.02, 0.16, 40, 1, true, Math.PI * 0.15, Math.PI * 0.85), new THREE.MeshStandardMaterial({ color: "#fbf6ea", roughness: 0.85, side: THREE.DoubleSide })); band.rotation.z = Math.PI / 2; band.position.y = cush.position.y; pg.add(band);
    for (const s of [-1, 1]) { const tie = mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 12), new THREE.MeshStandardMaterial({ color: "#8a1c22", roughness: 0.6 })); tie.rotation.y = Math.PI / 2; tie.position.set(s * (L / 2 - 0.01), cush.position.y, 0); pg.add(tie); } }
  return { quilt };
}

/** a zabuton floor cushion: silk, a puffed top, rounded soft corners, a piped seam and the three-thread tuft in the middle */
export function zabuton(p: THREE.Object3D, x: number, z: number, ry: number, base: string, seed: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const geo = softBox(0.56, 0.07, 0.6, 0.12, 0.035, seed), pp = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pp.count; i++) { const px = pp.getX(i), pz = pp.getZ(i), y = pp.getY(i); if (y > 0.07) pp.setY(i, y - 0.018 * Math.exp(-(px * px + pz * pz) / 0.003)); }
  geo.computeVertexNormals();
  const T = P.paint("zab|" + base, 256, 256, (c, w, h, rr) => P.silk(c, w, h, rr, base), seed);
  const m = new THREE.MeshPhysicalMaterial({ map: T, roughness: 0.55, sheen: 0.7, sheenColor: new THREE.Color("#ffb0a0") });
  g.add(mesh(geo, m));
  piping(g, softOutline(0.285, 0.305, 0.04, 80, 6), 0.008, new THREE.MeshStandardMaterial({ color: "#3a1418", roughness: 0.6 }));
  const tm = new THREE.MeshStandardMaterial({ color: "#e8b64c", roughness: 0.5 });
  for (let k = 0; k < 3; k++) { const th = mesh(new THREE.CapsuleGeometry(0.004, 0.03, 3, 6), tm, false); th.position.set(0, 0.058, 0); th.rotation.set(Math.PI / 2, 0, (k / 3) * Math.PI); g.add(th); }
  return g;
}
