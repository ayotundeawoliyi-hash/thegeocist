// Islands helpers: coconut palms (segmented ringed trunks + serrated folded fronds, merged), Samoan fales (open-sided,
// oval thatched roofs on stone platforms), hibiscus bushes, painted sign / price-tag textures, object size.
import * as THREE from "three";
import { Batch, bush, ctex, fit, LAT, mesh, rbox, rng, std, stdMap, rep } from "../kit";

export const sizeOf = (o: THREE.Object3D) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); };
const UP = new THREE.Vector3(0, 1, 0);
const orient = (g: THREE.BufferGeometry, from: THREE.Vector3, to: THREE.Vector3) => {
  const d = to.clone().sub(from), q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(from.clone().add(to).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))); return g;
};
const frondMats = new Map<string, THREE.MeshStandardMaterial>();
const frondMat = (c: string) => { let m = frondMats.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, vertexColors: true, side: THREE.DoubleSide }); frondMats.set(c, m); } return m; };
const trunkM = () => std("#8f6e4c", 0.95), nutM = () => std("#6f7d2a", 0.6), nutM2 = () => std("#7a5530", 0.7);

/** one folded, serrated frond along a drooping rachis (world coordinates) */
function frond(top: THREE.Vector3, a: number, L: number, e0: number, droop: number, W: number, r: () => number) {
  const N = 18, hz = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), pts: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) { const u = i / N; pts.push(top.clone().addScaledVector(hz, u * L * Math.cos(e0)).addScaledVector(UP, L * (Math.sin(e0) * u - droop * u * u))); }
  const pos: number[] = [], col: number[] = [], uv: number[] = [];
  const side = new THREE.Vector3().crossVectors(hz, UP).normalize(), tint = 0.92 + r() * 0.1;
  for (let i = 0; i < N; i++) {
    const c0 = pts[i], c1 = pts[i + 1], t = c1.clone().sub(c0).normalize();
    for (const sg of [-1, 1]) {
      const edge = (j: number) => { const u = j / N, w = W * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08 + 0.04)), 0.55) * (j % 2 ? 1 : 0.5);
        return pts[j].clone().addScaledVector(side, sg * w).addScaledVector(UP, -w * 0.55).addScaledVector(t, w * 0.45); };
      const e0v = edge(i), e1v = edge(i + 1);
      const tri = [c0, e0v, c1, e0v, e1v, c1];
      for (const p of tri) pos.push(p.x, p.y, p.z);
      const ce = tint * (1.02 - (i / N) * 0.05), ee = tint * 0.72, tipY = i / N > 0.8 ? 0.06 : 0;
      for (const isEdge of [0, 1, 0, 1, 1, 0]) { const v = isEdge ? ee : ce; col.push(v + tipY, v + tipY * 0.8, v * 0.9); uv.push(0, 0); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}
/** coconut palm at (x, z): height h, lean fraction, lean direction dir (rad: (sin dir, cos dir)), into the batches (trunk inked, fronds not) */
export function palm(bt: Batch, bn: Batch, x: number, z: number, h: number, lean: number, dir: number, seed: number) {
  const r = rng(seed * 17 + 3), d = new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)), base = new THREE.Vector3(x, 0, z);
  const P = (u: number) => base.clone().addScaledVector(d, lean * h * Math.pow(u, 1.7)).addScaledVector(UP, h * u);
  const segs = Math.round(h / 0.55);
  for (let i = 0; i < segs; i++) { const u0 = i / segs, u1 = (i + 1) / segs, r0 = 0.24 - 0.09 * u0, r1 = 0.24 - 0.09 * u1, a = P(u0), b = P(u1);
    const g = new THREE.CylinderGeometry(r1, r0 * 1.12, a.distanceTo(b) * 1.02, 9, 1); bt.add(orient(g, a, b), trunkM(), 0, 0, 0); }
  const top = P(1);
  bt.add(new THREE.SphereGeometry(0.28, 10, 8), std("#6f5a32", 0.9), top.x, top.y, top.z);
  const n = 15, col = ["#4fb23a", "#45a535", "#5cbf42"][seed % 3], m = frondMat(col);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + r() * 0.4, young = k % 5 === 0, L = (h / 9) * (3.3 + r() * 1.1) * (young ? 0.8 : 1);
    bn.add(frond(top, a, L, young ? 0.95 : 0.25 + r() * 0.45, young ? 0.35 : 0.75 + r() * 0.4, 0.62 * (h / 9) + 0.1, r), m, 0, 0, 0);
  }
  for (let k = 0; k < 5; k++) { const a = k * 1.3 + seed; bt.add(new THREE.SphereGeometry(0.19, 10, 8), k % 2 ? nutM() : nutM2(), top.x + Math.sin(a) * 0.3, top.y - 0.28 - (k % 2) * 0.12, top.z + Math.cos(a) * 0.3); }
}

/** thatch: rows of straw with darker course lines */
export const thatchTex = () => ctex("isl_thatch", 512, 512, (g, r) => {
  g.fillStyle = "#b5874c"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) { for (let i = 0; i < 520; i++) { const x = r() * 512, yy = y + r() * 60; g.strokeStyle = ["#d4a865", "#9c6f38", "#c4955a", "#8a5f2e", "#e0b877"][i % 5]; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (r() - 0.5) * 6, yy + 8 + r() * 16); g.stroke(); }
    g.fillStyle = "rgba(70,40,15,0.55)"; g.fillRect(0, y + 58, 512, 6); }
});
const matTex = () => ctex("isl_mat", 256, 256, (g) => { g.fillStyle = "#e3c98f"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) { g.fillStyle = (x + y) % 32 ? "#cfae6e" : "#ecd7a4"; g.fillRect(x + 1, y + 1, 14, 14); }
  g.strokeStyle = "#b0442c"; g.lineWidth = 8; g.strokeRect(10, 10, 236, 236); });
/** an open-sided Samoan fale: stone platform with steps, a ring of posts, an oval domed thatch roof, mats, rolled blinds */
export function fale(R: THREE.Object3D, bt: Batch, x: number, z: number, s: number, seed: number) {
  const r = rng(seed * 7 + 1), stone = std(["#8f8a82", "#9b958c", "#857f77"][seed % 3], 0.95), wood = std("#6b4a2e", 0.9);
  const ph = 0.6, rx = 3.1 * s, rz = 2.25 * s, H = 2.35 * s;
  bt.add(rbox(8.6 * s, ph, 6.4 * s, 0.12), stone, x, ph / 2, z);
  for (let k = 0; k < 2; k++) bt.add(rbox(1.8, 0.2, 0.5, 0.05), stone, x - 4.3 * s - 0.25 - k * 0.45, 0.1 + (1 - k) * 0.2, z);
  for (let i = 0; i < 300; i++) { if (r() > 0.5) continue; const a = r() * Math.PI * 2; bt.add(new THREE.SphereGeometry(0.12 + r() * 0.08, 6, 4), stone, x + Math.cos(a) * 4.25 * s, 0.2 + r() * 0.3, z + Math.sin(a) * 3.15 * s); if (i > 60) break; }
  const N = 12;
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; bt.add(new THREE.CylinderGeometry(0.09, 0.11, H, 8), wood, x + Math.cos(a) * rx, ph + H / 2, z + Math.sin(a) * rz); }
  for (const dx of [-0.8, 0.8]) bt.add(new THREE.CylinderGeometry(0.11, 0.13, H + 2.2 * s, 8), wood, x + dx * s, ph + (H + 2.2 * s) / 2, z);
  const prof = [[3.85, -0.05], [3.6, 0.3], [3.0, 0.95], [2.25, 1.6], [1.45, 2.15], [0.65, 2.55], [0.15, 2.7], [0.0, 2.72]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
  const rg = new THREE.LatheGeometry(prof, 36); rg.scale(1, 1, 0.74);
  const roof = mesh(rg, stdMap(rep(thatchTex(), 8, 2.5), { roughness: 0.95 }), x, ph + H - 0.12, z, R); roof.userData.ink = 0.0024;
  const ring = mesh(new THREE.TorusGeometry(3.8 * s, 0.09, 6, 40), std("#7a5328", 0.9), x, ph + H - 0.14, z, R); ring.rotation.x = Math.PI / 2; ring.scale.y = 0.74;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(3.6 * s, 2.4 * s), new THREE.MeshStandardMaterial({ map: matTex(), roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.position.set(x, ph + 0.012, z); fl.userData.noInk = true; fl.receiveShadow = true; R.add(fl);
  for (const sg of [-1, 1]) { const b = new THREE.CylinderGeometry(0.13, 0.13, 2.4 * s, 10); b.rotateX(Math.PI / 2); b.rotateY(Math.PI / 2); bt.add(b, std("#c9a86a", 0.9), x, ph + H - 0.35, z + sg * rz * 0.98, 0); }
}

/** a hibiscus bush: soft lumpy bush + flowers (5-petal discs with a yellow centre) on its upper surface */
export function hibiscus(R: THREE.Object3D, bt: Batch, bn: Batch, x: number, z: number, s: number, seed: number, fc = "#e8203a") {
  bush(R, x, z, s, seed % 2 ? "#2f8a2a" : "#3a9a30", seed); void bt;
  const r = rng(seed * 13 + 5), pm = std(fc, 0.55), cm = std("#ffd84a", 0.5), c = new THREE.Vector3(x, 0.35 * s, z);
  for (let i = 0; i < 14; i++) {
    const th = r() * Math.PI * 2, ph = r() * 1.2, nrm = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph) * 0.9 + 0.1, Math.sin(ph) * Math.sin(th)).normalize();
    const p = c.clone().add(new THREE.Vector3(nrm.x * 0.84 * s * 1.08, nrm.y * 0.525 * s * 1.1, nrm.z * 0.7 * s * 1.08));
    const q = new THREE.Quaternion().setFromUnitVectors(UP, nrm), M = new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1));
    const pet = new THREE.CylinderGeometry(0.11, 0.05, 0.05, 5); pet.applyMatrix4(M); bn.add(pet, pm, 0, 0, 0);
    const ce = new THREE.SphereGeometry(0.035, 6, 4); ce.applyMatrix4(new THREE.Matrix4().compose(p.clone().addScaledVector(nrm, 0.03), q, new THREE.Vector3(1, 1, 1))); bn.add(ce, cm, 0, 0, 0);
  }
}

/** a painted sign: bg (or transparent "rgba(0,0,0,0)"), centred lines with sizes, optional border colour */
export const signTex = (key: string, w: number, h: number, bg: string, fg: string, lines: string[], sizes: number[], border = "") => ctex(key, w, h, (g) => {
  g.clearRect(0, 0, w, h); if (bg !== "rgba(0,0,0,0)") { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  if (border) { g.strokeStyle = border; g.lineWidth = Math.max(8, h * 0.05); g.strokeRect(g.lineWidth / 2 + 6, g.lineWidth / 2 + 6, w - g.lineWidth - 12, h - g.lineWidth - 12); }
  g.textAlign = "center"; g.textBaseline = "middle"; const tot = sizes.reduce((a, b) => a + b * 1.12, 0); let y = h / 2 - tot / 2;
  lines.forEach((l, i) => { const sz = sizes[i] ?? 40; y += (sz * 1.12) / 2; g.fillStyle = fg; g.lineJoin = "round";
    if (bg === "rgba(0,0,0,0)") { g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 4; g.font = `900 ${sz}px ${LAT}`; g.strokeText(l, w / 2, y + 3); }
    fit(g, l, w / 2, y, sz, w * 0.9, LAT, "900"); y += (sz * 1.12) / 2; });
});
/** fluorescent starburst price tag */
export const tagTex = (price: string) => ctex("isl_tag" + price, 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512); g.beginPath(); for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, rr = i % 2 ? 196 : 250; g.lineTo(256 + Math.cos(a) * rr, 256 + Math.sin(a) * rr); } g.closePath();
  g.fillStyle = "#ffe82e"; g.fill(); g.lineWidth = 14; g.strokeStyle = "#e0262f"; g.stroke();
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#e0262f"; fit(g, "ONLY", 256, 168, 64, 260, LAT, "900"); g.fillStyle = "#14101a"; fit(g, price, 256, 286, 170, 330, LAT, "900");
});
